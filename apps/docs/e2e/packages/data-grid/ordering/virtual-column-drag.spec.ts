import { boxOf, expect, test } from '../../../fixtures'

import type { Page } from '@playwright/test'

const EXAMPLE = 'virtualized-column-drag'
const PORT = '[data-scrollport~="x"]'
const SOURCE = '[data-slot="th"][data-column-id="c1"]'
const HELD = '[data-slot="td"][data-column-id="c1"]'

async function pickUp(page: Page, rtl: boolean) {
	const handle = await boxOf(page.locator(SOURCE).locator('[data-slot="column-drag-handle"]'))
	const y = handle.y + handle.height / 2
	const x = handle.x + handle.width / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + (rtl ? -16 : 16), y, { steps: 4 })
	await expect(page.locator(`${SOURCE}[data-column-dragging]`).first()).toBeVisible()
	return y
}

async function scrollWhileHeld(page: Page, y: number, rtl: boolean, minimum: number) {
	const port = page.locator(PORT)
	const box = await boxOf(port)
	const edge = rtl ? box.x + 8 : box.x + box.width - 8
	await page.mouse.move(edge, y, { steps: 10 })
	let tick = 0
	await expect
		.poll(
			async () => {
				await page.mouse.move(edge + (tick++ % 2), y)
				return port.evaluate((element) => Math.abs(element.scrollLeft))
			},
			{ timeout: 15_000 },
		)
		.toBeGreaterThan(minimum)
	return box
}

test.describe('dragging a column past the horizontal window', () => {
	for (const rtl of [false, true]) {
		test(`keeps the source and commits into the new window in ${rtl ? 'RTL' : 'LTR'}`, async ({ grid, page }) => {
			await grid.open(EXAMPLE)
			if (rtl) await page.getByLabel('Right to left').check()
			const y = await pickUp(page, rtl)
			const port = page.locator(PORT)
			const box = await scrollWhileHeld(page, y, rtl, 850)
			await expect(page.locator(HELD).first()).toBeAttached()

			// Leave the autoscroll band, then aim at a complete center track in the new window.
			await page.mouse.move(box.x + box.width / 2, y, { steps: 6 })
			const target = await port.evaluate((element) => {
				const box = element.getBoundingClientRect()
				for (const header of element.querySelectorAll<HTMLElement>(
					'[data-slot="th"][data-column-id]:not([data-pinned])',
				)) {
					const id = header.dataset.columnId
					const cell = header.getBoundingClientRect()
					if (id && id !== 'c1' && cell.left > box.left + 130 && cell.right < box.right - 130) {
						return { id, x: (cell.left + cell.right) / 2, y: (cell.top + cell.bottom) / 2 }
					}
				}
				return null
			})
			if (!target) throw new Error('No visible center column to release onto')
			await page.mouse.move(target.x, target.y, { steps: 6 })
			await page.mouse.up()

			const order = page.getByLabel('Committed column order')
			const expected = Array.from({ length: 31 }, (_, index) => `c${String(index)}`)
			const destination = expected.indexOf(target.id)
			expect(destination).toBeGreaterThan(5)
			expected.splice(1, 1)
			expected.splice(destination, 0, 'c1')
			await expect(order).toHaveText(expected.join(' '))
		})
	}

	for (const finish of ['escape', 'outside release'] as const) {
		test(`releases the held column on ${finish} without committing`, async ({ grid, page }) => {
			await grid.open(EXAMPLE)
			const y = await pickUp(page, false)
			const box = await scrollWhileHeld(page, y, false, 700)
			await expect(page.locator(HELD).first()).toBeAttached()
			if (finish === 'escape') await page.keyboard.press('Escape')
			else await page.mouse.move(box.x + box.width / 2, box.y - 20, { steps: 6 })
			await page.mouse.up()
			await expect(page.getByLabel('Committed column order')).toBeEmpty()
			await expect(page.locator(HELD)).toHaveCount(0)
		})
	}
})
