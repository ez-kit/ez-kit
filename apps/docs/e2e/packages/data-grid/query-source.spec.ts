import { expect, test, toggle } from '../../fixtures'

import type { Page } from '@playwright/test'

const usersApi = /\/api\/examples\/query-source\/[^/?]+/

function isUsersQuery(url: string, search: string) {
	return usersApi.test(url) && new URL(url).searchParams.get('search') === search
}

test('query source paginates, accumulates infinite pages and changes collection', async ({ page, grid }) => {
	await grid.open('query-source')
	await expect(grid.rows()).toHaveCount(3)
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()
	await page.getByRole('button', { name: 'Next', exact: true }).click()
	await expect(page.getByText('Dorothy', { exact: true })).toBeVisible()
	await expect(page.getByText('Ada', { exact: true })).toHaveCount(0)
	await page.getByLabel('Pagination mode').selectOption('infinite')
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()
	await expect(grid.rows()).toHaveCount(3)
	await page.getByRole('button', { name: /load more/i }).click()
	await expect(grid.rows()).toHaveCount(6)
	await page.getByRole('searchbox', { name: /search/i }).fill('Grace')
	await expect(page.getByText('Grace', { exact: true })).toBeVisible()
	await expect(grid.rows()).toHaveCount(1)
	await page.getByLabel('Pagination mode').selectOption('pages')
	await expect(grid.rows()).toHaveCount(1)
	await expect(page.getByText('Grace', { exact: true })).toBeVisible()
})

test('query demo creates, edits and deletes users over HTTP', async ({ page, grid }) => {
	await grid.open('query-source')
	await expect(grid.rows()).toHaveCount(3)
	await page.getByRole('button', { name: '+ Add', exact: true }).click()
	const dialog = page.getByRole('dialog')
	await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('New user')
	await dialog.getByRole('button', { name: 'Save', exact: true }).click()
	await expect(dialog).toHaveCount(0)
	await expect(page.getByText('New user', { exact: true })).toBeVisible()
	const created = grid.rows().filter({ hasText: 'New user' })
	await created.getByRole('button', { name: 'Edit', exact: true }).click()
	await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Updated user')
	await dialog.getByRole('button', { name: 'Save', exact: true }).click()
	await expect(dialog).toHaveCount(0)
	await expect(page.getByText('Updated user', { exact: true })).toBeVisible()
	await grid.rows().filter({ hasText: 'Updated user' }).getByRole('button', { name: 'Delete', exact: true }).click()
	await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click()
	await expect(page.getByText('Updated user', { exact: true })).toHaveCount(0)
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()
	const checkboxes = page.locator('[data-slot="tbody"]').getByRole('checkbox')
	await toggle(checkboxes.first())
	await toggle(checkboxes.nth(1))
	await page.locator('[data-slot="action-bar"]').getByRole('button', { name: 'Delete', exact: true }).click()
	await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click()
	await expect(page.getByText('Ada', { exact: true })).toHaveCount(0)
	await expect(page.getByText('Barbara', { exact: true })).toHaveCount(0)
	await expect(page.getByText('Carol', { exact: true })).toBeVisible()
})

test('search resets the server offset and shows the filtered total', async ({ page, grid }) => {
	await grid.open('query-source')
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()

	const next = page.getByRole('button', { name: 'Next', exact: true })
	await next.click()
	await expect(page.getByText('Dorothy', { exact: true })).toBeVisible()
	await next.click()
	await expect(page.getByText('Grace', { exact: true })).toBeVisible()

	const filtered = page.waitForResponse((response) => isUsersQuery(response.url(), 'Ada'))
	await page.getByRole('searchbox', { name: /search/i }).fill('Ada')
	const response = await filtered
	expect(response.status()).toBe(200)
	const params = new URL(response.url()).searchParams
	expect(params.get('offset')).toBe('0')
	expect(params.get('limit')).toBe('3')
	expect(await response.json()).toEqual({ items: [{ id: 'Ada', name: 'Ada' }], total: 1, next: null })
	await expect(grid.rows()).toHaveCount(1)
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()
	await expect(next).toBeDisabled()
})

test('an earlier search completing last does not replace newer results', async ({ page, grid }) => {
	await grid.open('query-source')
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()

	let releaseOld = () => {}
	const oldCanFinish = new Promise<void>((resolve) => {
		releaseOld = resolve
	})
	await page.route(
		(url) => isUsersQuery(url.href, 'Barbara'),
		async (route) => {
			await oldCanFinish
			const response = await route.fetch()
			expect(response.status()).toBe(200)
			expect(await response.json()).toEqual({
				items: [{ id: 'Barbara', name: 'Barbara' }],
				total: 1,
				next: null,
			})
			await route.fulfill({ response })
		},
	)

	const search = page.getByRole('searchbox', { name: /search/i })
	try {
		const oldStarted = page.waitForRequest((request) => isUsersQuery(request.url(), 'Barbara'))
		await search.fill('Barbara')
		await oldStarted
		const latest = page.waitForResponse((response) => isUsersQuery(response.url(), 'Grace'))
		await search.fill('Grace')
		expect((await latest).status()).toBe(200)
		await expect(grid.rows()).toHaveCount(1)
		await expect(page.getByText('Grace', { exact: true })).toBeVisible()
	} finally {
		releaseOld()
		await page.unrouteAll({ behavior: 'wait' })
	}

	await expect(grid.rows()).toHaveCount(1)
	await expect(page.getByText('Grace', { exact: true })).toBeVisible()
	await expect(page.getByText('Barbara', { exact: true })).toHaveCount(0)
})

test('an HTTP validation failure keeps the draft and allows retrying', async ({ page, grid }) => {
	await grid.open('query-source')
	const ada = grid.rows().filter({ hasText: 'Ada' })
	await ada.getByRole('button', { name: 'Edit', exact: true }).click()
	const dialog = page.getByRole('dialog')
	const name = dialog.getByRole('textbox', { name: 'Name', exact: true })
	const save = dialog.getByRole('button', { name: 'Save', exact: true })
	const waitForUpdate = () =>
		page.waitForResponse((response) => usersApi.test(response.url()) && response.request().method() === 'PATCH')

	await name.fill('Barbara')
	const rejected = waitForUpdate()
	await save.click()
	const failure = await rejected
	expect(failure.status()).toBe(422)
	expect(failure.request().postDataJSON()).toEqual({ id: 'Ada', name: 'Barbara' })
	await expect(dialog.getByRole('alert')).toHaveText('A user with this name already exists')
	await expect(name).toHaveValue('Barbara')

	await name.fill('Ada Lovelace')
	const accepted = waitForUpdate()
	await save.click()
	expect((await accepted).status()).toBe(200)
	await expect(dialog).toHaveCount(0)
	await expect(grid.rows().first()).toHaveText(/Ada Lovelace/)
})

async function confirmBulkDelete(page: Page) {
	await page.locator('[data-slot="action-bar"]').getByRole('button', { name: 'Delete', exact: true }).click()
	const confirmation = page.getByRole('alertdialog')
	await expect(confirmation).toContainText('Delete selected users?')
	const response = page.waitForResponse(
		(result) => usersApi.test(result.url()) && result.request().method() === 'DELETE',
	)
	await confirmation.getByRole('button', { name: 'Delete', exact: true }).click()
	return response
}

test('retries an HTTP refresh failure on the same page and keeps the loaded rows', async ({ page, grid }) => {
	await grid.open('query-source')
	await expect(page.getByText('Ada', { exact: true })).toBeVisible()
	await page.getByRole('button', { name: 'Next', exact: true }).click()
	await expect(page.getByText('Dorothy', { exact: true })).toBeVisible()

	const failedRead = page.waitForResponse((response) => usersApi.test(response.url()) && response.status() === 503)
	await page.getByRole('button', { name: 'Simulate refresh failure', exact: true }).click()
	const failure = await failedRead
	expect(failure.request().method()).toBe('GET')
	expect(new URL(failure.url()).searchParams.get('offset')).toBe('3')
	await expect(page.getByRole('alert').filter({ hasText: 'Could not refresh users. Try again.' })).toBeVisible()
	await expect(grid.columnText('name')).resolves.toEqual(['Dorothy', 'Evelyn', 'Frances'])

	const successfulRead = page.waitForResponse((response) => response.url() === failure.url())
	await page.getByRole('button', { name: 'Retry refresh', exact: true }).click()
	expect((await successfulRead).status()).toBe(200)
	await expect(page.getByRole('button', { name: 'Retry refresh', exact: true })).toHaveCount(0)
	await expect(page.getByRole('button', { name: 'Simulate refresh failure', exact: true })).toBeEnabled()
	await expect(grid.columnText('name')).resolves.toEqual(['Dorothy', 'Evelyn', 'Frances'])
})

test('sends selected IDs from two pages in one bulk delete and refreshes the collection', async ({ page, grid }) => {
	await grid.open('query-source')
	await toggle(grid.rows().filter({ hasText: 'Ada' }).getByRole('checkbox'))
	await page.getByRole('button', { name: 'Next', exact: true }).click()
	await toggle(grid.rows().filter({ hasText: 'Dorothy' }).getByRole('checkbox'))

	let deleteRequests = 0
	page.on('request', (request) => {
		if (usersApi.test(request.url()) && request.method() === 'DELETE') deleteRequests += 1
	})
	const refreshed = page.waitForResponse(
		(response) => usersApi.test(response.url()) && response.request().method() === 'GET',
	)
	const deletion = await confirmBulkDelete(page)
	expect(deletion.status()).toBe(200)
	expect(deletion.request().postDataJSON()).toEqual({ ids: ['Ada', 'Dorothy'] })
	expect(await deletion.json()).toEqual({ deletedIds: ['Ada', 'Dorothy'], failed: [] })
	expect(await (await refreshed).json()).toMatchObject({ total: 7 })
	await expect(page.getByRole('alertdialog')).toHaveCount(0)
	await expect(page.getByText('Grace', { exact: true })).toBeVisible()

	await page.getByRole('button', { name: 'Previous', exact: true }).click()
	await expect(page.getByText('Barbara', { exact: true })).toBeVisible()
	await expect(grid.columnText('name')).resolves.toEqual(['Barbara', 'Carol', 'Evelyn'])
	expect(deleteRequests).toBe(1)
})

test('reports partial bulk success and keeps the rejected user in the refreshed data', async ({ page, grid }) => {
	await grid.open('query-source')
	await toggle(grid.rows().filter({ hasText: 'Ada' }).getByRole('checkbox'))
	const next = page.getByRole('button', { name: 'Next', exact: true })
	await next.click()
	await expect(page.getByText('Dorothy', { exact: true })).toBeVisible()
	await next.click()
	await toggle(grid.rows().filter({ hasText: 'Grace' }).getByRole('checkbox'))

	const refreshed = page.waitForResponse(
		(response) => usersApi.test(response.url()) && response.request().method() === 'GET',
	)
	const deletion = await confirmBulkDelete(page)
	expect(deletion.status()).toBe(200)
	expect(deletion.request().postDataJSON()).toEqual({ ids: ['Ada', 'Grace'] })
	expect(await deletion.json()).toEqual({
		deletedIds: ['Ada'],
		failed: [{ id: 'Grace', name: 'Grace', reason: 'Protected demo user' }],
	})
	expect(await (await refreshed).json()).toMatchObject({ total: 8 })
	await expect(page.getByRole('status').filter({ hasText: 'Deleted 1. Could not delete 1.' })).toContainText(
		'Grace: Protected demo user',
	)
	await expect(page.getByRole('alertdialog')).toHaveCount(0)

	const search = page.getByRole('searchbox', { name: /search/i })
	await search.fill('Grace')
	await expect(page.getByText('Grace', { exact: true })).toBeVisible()
	await expect(grid.rows()).toHaveCount(1)
	const searched = page.waitForResponse((response) => isUsersQuery(response.url(), 'Ada'))
	await search.fill('Ada')
	expect(await (await searched).json()).toEqual({ items: [], total: 0, next: null })
	await expect(grid.rows()).toHaveCount(0)
})
