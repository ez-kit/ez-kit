import { expect, test } from '@playwright/test'

test('cached snapshots restore separately for each scope and instance', async ({ page }) => {
	await page.goto('/docs/zu-store/persist/cache')
	const width = (value: number) => page.getByText('Panel width: ' + String(value), { exact: true })
	const increase = page.getByRole('button', { name: 'Increase width' })
	const switchPanel = page.getByRole('button', { name: 'Switch panel' })

	await expect(width(320)).toBeVisible()
	await increase.click()
	await expect(width(360)).toBeVisible()
	await switchPanel.click()
	await expect(width(320)).toBeVisible()
	await switchPanel.click()
	await expect(width(360)).toBeVisible()
	await page.reload()
	await expect(width(360)).toBeVisible()
})

test('React Router updates the store from a shared query and Back', async ({ page }) => {
	await page.goto('/docs/zu-store/persist/quick-start-url')
	const search = page.getByRole('textbox', { name: 'Search', exact: true })
	await expect(search).toHaveValue('boots')
	await page.getByRole('link', { name: 'Open shared filters' }).click()
	await expect(search).toHaveValue('shoes')
	await page.getByRole('button', { name: 'Back in demo' }).click()
	await expect(search).toHaveValue('boots')
	await page.getByRole('button', { name: 'Next page' }).click()
	await expect(page.getByText('/products?q=boots&page=3', { exact: true })).toBeVisible()
})
