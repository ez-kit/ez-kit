import { expect, test } from '../../../fixtures'

import type { Page } from '@playwright/test'

const EXAMPLE = 'virtualized-navigation'
const PORT = '[data-scrollport~="x"]'
const TABLE = '[data-slot="table"]'

function cell(page: Page, row: string, column: string) {
	return page.locator(`[data-row-id="${row}"] [data-column-id="${column}"]`)
}

function offsets(page: Page) {
	return page.locator(PORT).evaluate((element) => ({ top: element.scrollTop, left: element.scrollLeft }))
}

test.describe('logical grid scrolling and navigation', () => {
	test.beforeEach(async ({ grid }) => {
		await grid.open(EXAMPLE)
	})

	for (const rtl of [false, true]) {
		test(`reveals a remote cell and exposes logical indices in ${rtl ? 'RTL' : 'LTR'}`, async ({ page }) => {
			if (rtl) await page.getByLabel('Right to left').check()
			const target = cell(page, 'r100', 'c20')
			await expect(target).toHaveCount(0)
			const reveal = page.getByRole('button', { name: 'Reveal cell' })
			await reveal.click()
			await expect(target).toHaveText('r100/c20')
			await expect(target).toHaveAttribute('aria-colindex', '20')
			await expect(cell(page, 'r100', 'c0')).toHaveAttribute('aria-colindex', '1')
			await expect(cell(page, 'r100', 'c31')).toHaveAttribute('aria-colindex', '31')
			await expect(cell(page, 'r100', '__actions__')).toHaveAttribute('aria-colindex', '32')
			await expect(page.getByRole('gridcell', { name: 'r100/c20', exact: true })).toBeVisible()
			await expect(page.locator(TABLE)).toHaveAttribute('aria-colcount', '32')
			await expect(page.locator(TABLE)).toHaveAttribute('aria-rowcount', '161')
			await expect(reveal).toBeFocused()
			await expect
				.poll(async () => {
					const free = await page.locator(PORT).evaluate((port) => {
						const box = port.getBoundingClientRect()
						const row = port.querySelector('[data-row-id="r100"]')
						const sumPinned = (side: string) =>
							Array.from(row?.querySelectorAll(`[data-pinned="${side}"]`) ?? []).reduce(
								(width, node) => width + node.getBoundingClientRect().width,
								0,
							)
						const sign = getComputedStyle(port).direction === 'rtl' ? -1 : 1
						const header = port.querySelector('[data-slot="thead"]')?.getBoundingClientRect().height ?? 0
						const top = port.querySelector('[data-pinned="top"]')?.getBoundingClientRect().height ?? 0
						const bottom = port.querySelector('[data-pinned="bottom"]')?.getBoundingClientRect().height ?? 0
						return {
							x: box.left + port.clientLeft + (port.clientWidth + sign * (sumPinned('start') - sumPinned('end'))) / 2,
							y: box.top + port.clientTop + (port.clientHeight + header + top - bottom) / 2,
						}
					})
					const rect = await target.boundingBox()
					if (!rect) return Infinity
					return Math.max(Math.abs(rect.y + rect.height / 2 - free.y), Math.abs(rect.x + rect.width / 2 - free.x))
				})
				.toBeLessThan(1.1)
			expect(rtl ? (await offsets(page)).left < 0 : (await offsets(page)).left > 0).toBe(true)
		})
	}

	test('leaves both axes unchanged for a missing row or a hidden column', async ({ page }) => {
		const before = await offsets(page)
		const reveal = page.getByRole('button', { name: 'Reveal cell' })
		await page.getByLabel('Target column').fill('c9')
		await reveal.click()
		expect(await offsets(page)).toEqual(before)
		await page.getByLabel('Target column').fill('c20')
		await page.getByLabel('Target row').fill('not-in-the-model')
		await reveal.click()
		expect(await offsets(page)).toEqual(before)
	})

	test('can align the first mounted row after a nonsticky header scrolls out', async ({ kit, page }) => {
		await page.goto(`/examples/${kit}/${EXAMPLE}?theme=light&nonsticky=1`)
		await page.getByLabel('Alignment').selectOption('start')
		await page.getByRole('button', { name: 'Reveal row' }).click()
		await expect(cell(page, 'r100', 'c1')).toBeInViewport()
	})

	for (const [mode, rows, columns] of [
		['row-only', true, false],
		['column-only', false, true],
		['ordinary', false, false],
	] as const) {
		test(`keeps the other axis in place in the ${mode} layout`, async ({ page }) => {
			const rowToggle = page.getByLabel('Window rows')
			const columnToggle = page.getByLabel('Window columns')
			const revealRow = page.getByRole('button', { name: 'Reveal row' })
			const revealColumn = page.getByRole('button', { name: 'Reveal column' })
			await rowToggle.setChecked(rows)
			await columnToggle.setChecked(columns)
			await page.locator(PORT).evaluate((element) => {
				element.scrollTo({ top: 0, left: 0, behavior: 'instant' })
			})
			await revealColumn.click()
			await expect.poll(async () => (await offsets(page)).left).toBeGreaterThan(1500)
			expect((await offsets(page)).top).toBe(0)
			const horizontal = (await offsets(page)).left
			await revealRow.click()
			await expect(cell(page, 'r100', 'c20')).toBeInViewport()
			expect((await offsets(page)).left).toBe(horizontal)
			expect((await offsets(page)).top).toBeGreaterThan(3000)
		})
	}

	test('reveals logical endpoints on keyboard intent and reverses direction', async ({ page }) => {
		const first = cell(page, 'r1', 'c1')
		await first.focus()
		await page.keyboard.press('Control+End')
		await expect(cell(page, 'r159', '__actions__')).toBeFocused()
		await page.keyboard.press('ArrowUp')
		await expect(cell(page, 'r158', '__actions__')).toBeFocused()
		await page.keyboard.press('ArrowLeft')
		await expect(cell(page, 'r158', 'c31')).toBeFocused()
		await page.keyboard.press('ArrowLeft')
		await expect(cell(page, 'r158', 'c30')).toBeFocused()
		await page.keyboard.press('Home')
		await expect(cell(page, 'r158', 'c0')).toBeFocused()
	})
})

test('focuses a group header when only one of its columns is mounted', async ({ kit, page }) => {
	test.skip(kit !== 'shadcn', 'HeroUI renders only leaf headers.')
	await page.goto(`/examples/${kit}/virtualized-columns?theme=light&exact=1&grouped=1&overscan=0`)
	const fixture = page.getByTestId('column-window-fixture')
	await fixture.evaluate((element) => {
		element.style.width = '200px'
	})
	const group = fixture.getByRole('columnheader', { name: 'Center columns' })
	const first = fixture.getByRole('columnheader', { name: 'c0', exact: true })
	await expect(first).toBeVisible()
	await expect(fixture.getByRole('columnheader', { name: 'c1', exact: true })).toHaveCount(0)
	await expect(group).toHaveAttribute('colspan', '1')
	await first.focus()
	await page.keyboard.press('ArrowUp')
	await expect(group).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(first).toBeFocused()
})
