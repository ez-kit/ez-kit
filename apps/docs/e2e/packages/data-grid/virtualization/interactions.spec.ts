import { expect, test } from '../../../fixtures'

import type { Page } from '@playwright/test'

const EXAMPLE = 'virtualized-interactions'
const PORT = '[data-scrollport~="x"]'

function row(page: Page, id: string) {
	return page.locator(`[data-row-id="${id}"]`)
}

function cell(page: Page, rowId: string, columnId: string) {
	return row(page, rowId).locator(`[data-column-id="${columnId}"]`)
}

async function scrollTo(page: Page, left: number, top: number) {
	await page.locator(PORT).evaluate(
		(element, offset) => {
			element.scrollTo(offset)
		},
		{ left, top, behavior: 'instant' } as const,
	)
}

async function height(page: Page, id: string) {
	const box = await row(page, id).boundingBox()
	return box?.height ?? 0
}

test.describe('windowed row measurements and editors', () => {
	test.beforeEach(async ({ grid }) => {
		await grid.open(EXAMPLE)
	})

	test('retains the maximum measured row height until data changes', async ({ page }) => {
		const tallCell = cell(page, 'r0', 'c4')
		await expect(tallCell).toHaveCount(0)
		await expect(row(page, 'r0')).toBeVisible()
		const initial = await height(page, 'r0')
		expect(initial).toBeGreaterThan(0)
		expect(initial).toBeLessThan(64)
		await scrollTo(page, 400, 0)
		await expect(tallCell).toHaveText('r0:c4')
		await expect.poll(() => height(page, 'r0')).toBeGreaterThanOrEqual(96)
		const maximum = await height(page, 'r0')

		await scrollTo(page, 0, 0)
		await expect(tallCell).toHaveCount(0)
		await expect.poll(() => height(page, 'r0')).toBeCloseTo(maximum, 0)
		await scrollTo(page, 0, 4000)
		await expect(row(page, 'r0')).toHaveCount(0)
		await scrollTo(page, 0, 0)
		await expect.poll(() => height(page, 'r0')).toBeCloseTo(maximum, 0)

		await page.getByRole('button', { name: 'Replace data' }).click()
		await expect.poll(() => height(page, 'r0')).toBeCloseTo(initial, 0)
		await page.getByRole('button', { name: 'Toggle measured heights' }).click()
		await expect.poll(() => height(page, 'r0')).toBeCloseTo(64, 0)
	})

	test('evicts a diagonal cell editor and remounts it with its value without committing or focusing', async ({
		page,
	}) => {
		const first = cell(page, 'r0', 'c0')
		await first.dblclick()
		await first.locator('input').fill('Edited value')
		await expect(first.locator('input')).toBeFocused()

		await scrollTo(page, 900, 4000)
		await expect(row(page, 'r0')).toHaveCount(0)
		await expect(page.locator('[data-editing-cell]')).toHaveCount(0)
		await expect(page.getByLabel('Save count')).toHaveText('0')

		await scrollTo(page, 0, 0)
		await expect(first.locator('input')).toHaveValue('Edited value')
		await expect(first.locator('input')).not.toBeFocused()
		await expect(page.getByLabel('Save count')).toHaveText('0')
		await page.getByRole('button', { name: 'Outside' }).click()
		await expect(page.getByLabel('Save count')).toHaveText('1')
	})

	test('leaves Enter and Escape in a header filter to the filter after editor eviction', async ({ page }) => {
		const first = cell(page, 'r0', 'c0')
		const input = first.locator('input')
		const saves = page.getByLabel('Save count')
		await first.dblclick()
		await input.fill('Still editing')
		await expect(input).toBeFocused()

		await scrollTo(page, 0, 5000)
		await expect(input).toHaveCount(0)
		const filter = page.getByRole('textbox', { name: 'Filter c0' })
		await filter.focus()
		await expect(filter).toBeFocused()
		await filter.press('Enter')
		await expect(saves).toHaveText('0')
		await filter.press('Escape')

		await scrollTo(page, 0, 0)
		await expect(input).toHaveValue('Still editing')
		await input.press('Enter')
		await expect(saves).toHaveText('1')
	})

	test('holds the cell and row of an active IME composition through a diagonal scroll', async ({ page }) => {
		const first = cell(page, 'r0', 'c0')
		await first.dblclick()
		const input = first.locator('input')
		await expect(input).toBeFocused()
		await input.dispatchEvent('compositionstart', { bubbles: true })
		await scrollTo(page, 900, 4000)

		await expect(row(page, 'r0')).toHaveAttribute('data-virtual', 'row-held')
		await expect(first.locator('input')).toHaveCount(1)
		await input.dispatchEvent('compositionend', { bubbles: true })
		await expect(first).toHaveCount(0)
		await expect(page.getByLabel('Save count')).toHaveText('0')
	})
})

test('keeps the top visible row at its offset when an overscan row grows', async ({ grid, page }) => {
	await grid.open(EXAMPLE)
	const first = row(page, 'r0')
	await expect
		.poll(() => first.evaluate((element) => Number.parseFloat(getComputedStyle(element).minHeight)))
		.toBeGreaterThan(0)
	const start = Math.ceil(await height(page, 'r0')) + 8
	await scrollTo(page, 0, start)
	const anchor = row(page, 'r1')
	await expect(anchor).toBeVisible()
	// The c0 header also owns the filter. Its disappearance changes the sticky inset.
	const displacement = () =>
		anchor.evaluate((element) => {
			const header = element.closest('table')?.querySelector('thead')
			if (!header) throw new Error('Missing sticky header')
			return element.getBoundingClientRect().top - header.getBoundingClientRect().bottom
		})
	const before = await displacement()
	await scrollTo(page, 400, start)
	await expect.poll(() => height(page, 'r0')).toBeGreaterThanOrEqual(96)
	await expect.poll(async () => Math.abs((await displacement()) - before)).toBeLessThan(1.1)
})

test('drops observers for evicted rows, fixed mode and unmount', async ({ grid, page }) => {
	await page.addInitScript(() => {
		const Original = window.ResizeObserver
		const active = new Map<ResizeObserver, Set<Element>>()
		const testWindow = window as Window & { observedRowCount?: () => number }
		testWindow.observedRowCount = () => [...active.values()].reduce((sum, targets) => sum + targets.size, 0)
		window.ResizeObserver = class extends Original {
			override observe(target: Element, options?: ResizeObserverOptions) {
				if (target.hasAttribute('data-row-id')) {
					const targets = active.get(this) ?? new Set<Element>()
					targets.add(target)
					active.set(this, targets)
				}
				super.observe(target, options)
			}
			override unobserve(target: Element) {
				active.get(this)?.delete(target)
				super.unobserve(target)
			}
			override disconnect() {
				active.delete(this)
				super.disconnect()
			}
		}
	})

	await grid.open(EXAMPLE)
	const observed = () =>
		page.evaluate(() => (window as Window & { observedRowCount?: () => number }).observedRowCount?.())
	await expect.poll(observed).toBeGreaterThan(0)
	const firstId = () => grid.rows().first().getAttribute('data-row-id')
	for (const offset of [900, 0, 1800, 300]) {
		const previous = await firstId()
		await scrollTo(page, offset, offset * 3)
		await expect.poll(firstId).not.toBe(previous)
		await expect.poll(observed).toBeLessThan(26)
	}
	await page.getByRole('button', { name: 'Toggle measured heights' }).click()
	await expect.poll(observed).toBe(0)
	await page.getByRole('button', { name: 'Toggle measured heights' }).click()
	await expect.poll(observed).toBeGreaterThan(0)
	await page.getByRole('button', { name: 'Toggle grid mount' }).click()
	await expect(page.locator(PORT)).toHaveCount(0)
	await expect.poll(observed).toBe(0)
})

test('commits a pending header filter once after the column leaves the window', async ({ grid, page }) => {
	await grid.open(EXAMPLE)
	const filter = page.getByRole('textbox', { name: 'Filter c0' })
	await filter.fill('pending filter')
	await scrollTo(page, 800, 0)
	await expect(filter).toHaveCount(0)
	await expect(page.getByLabel('Applied filter')).toHaveText('pending filter')
})

test('restores a numeric editor after its column is evicted', async ({ grid, page }, testInfo) => {
	await grid.open(EXAMPLE)
	const amount = cell(page, 'r0', 'c1')
	await amount.dblclick()
	const input = amount.locator('input')
	// React Aria exposes partial text; HTML number inputs expose only a numeric spelling or blank.
	const next = testInfo.project.name === 'heroui' ? '-' : '12.5'
	await input.fill(next)
	await expect(input).toHaveValue(next)
	await scrollTo(page, 800, 0)
	await expect(input).toHaveCount(0)
	await scrollTo(page, 0, 0)
	await expect(input).toHaveValue(next)
	await expect(input).not.toBeFocused()
	await expect(page.getByLabel('Save count')).toHaveText('0')
})
