import { boxOf, expect, test } from '../../../fixtures'

import type { Page } from '@playwright/test'

const EXAMPLE = 'virtualized-column-drag'
const PORT = '[data-scrollport~="x"]'
const SOURCE = '[data-slot="th"][data-column-id="c1"]'
const HELD = '[data-slot="td"][data-column-id="c1"]'
const INSERTION_EDGE = '[data-column-drop-side]'

async function pickUp(page: Page, rtl: boolean, source = SOURCE) {
	const handle = await boxOf(page.locator(source).locator('[data-slot="column-drag-handle"]'))
	const y = handle.y + handle.height / 2
	const x = handle.x + handle.width / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + (rtl ? -16 : 16), y, { steps: 4 })
	await expect(page.locator(`${source}[data-column-dragging]`).first()).toBeVisible()
	return y
}

async function pickUpWithKeyboard(page: Page) {
	const handle = page
		.getByRole('columnheader', { name: 'Reorder column c1', exact: true })
		.getByRole('button', { name: 'Reorder column', exact: true })
	await expect(handle).toHaveAttribute('aria-describedby', /dnd-kit/)
	// Wait for collection focus to settle without scrolling the header during fixture setup.
	await expect
		.poll(() =>
			handle.evaluate(async (element) => {
				element.focus({ preventScroll: true })
				await new Promise<void>((resolve) => {
					requestAnimationFrame(() => {
						requestAnimationFrame(() => {
							resolve()
						})
					})
				})
				return element.ownerDocument.activeElement === element
			}),
		)
		.toBe(true)
	await page.keyboard.press('Space')
	await expect(page.locator(`${SOURCE}[data-column-dragging]`).first()).toBeVisible()
	return handle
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
						return { x: (cell.left + cell.right) / 2, y: (cell.top + cell.bottom) / 2 }
					}
				}
				return null
			})
			if (!target) throw new Error('No visible center column to release onto')
			await page.mouse.move(target.x, target.y, { steps: 6 })

			const edge = port.locator(INSERTION_EDGE)
			await expect(edge).toHaveAttribute('data-column-drop-side', 'end')
			await expect
				.poll(() => edge.evaluate((header) => getComputedStyle(header, '::before').borderInlineStartWidth))
				.toBe('3px')
			const preview = await edge.getAttribute('data-column-id')
			await expect(page.getByLabel('Committed column order')).toBeEmpty()

			// The horizontal window and drag transforms can move headers after aiming. Read the
			// header hit by the real release before the document sensor handles the drop.
			const release = await port.evaluateHandle((element) => ({
				columnId: new Promise<string | undefined>((resolve) => {
					const document = element.ownerDocument
					const view = document.defaultView
					if (!view) throw new Error('The grid does not have a window')
					view.addEventListener(
						'pointerup',
						(event) => {
							const header = document
								.elementFromPoint(event.clientX, event.clientY)
								?.closest<HTMLElement>('[role="columnheader"]')
							resolve(header && element.contains(header) ? header.dataset.columnId : undefined)
						},
						{ capture: true, once: true },
					)
				}),
			}))
			await page.mouse.up()
			const columnId = await release.evaluate((sample) => sample.columnId)
			await release.dispose()
			expect(preview).toBe(columnId)
			await expect(edge).toHaveCount(0)

			const order = page.getByLabel('Committed column order')
			const expected = Array.from({ length: 31 }, (_, index) => `c${String(index)}`)
			const destination = expected.findIndex((id) => id === columnId)
			expect(destination).toBeGreaterThan(5)
			expected.splice(1, 1)
			expected.splice(destination, 0, 'c1')
			await expect(order).toHaveText(expected.join(' '))
		})

		test(`moves a keyboard drag through multiple windows in ${rtl ? 'RTL' : 'LTR'}`, async ({ grid, page }) => {
			await grid.open(EXAMPLE)
			if (rtl) {
				await page.getByLabel('Right to left').check()
				await expect
					.poll(() => page.locator(PORT).evaluate((element) => getComputedStyle(element).direction))
					.toBe('rtl')
			}
			await pickUpWithKeyboard(page)

			// A step into the start pin is refused. Reversing after later steps still moves by one.
			await page.keyboard.press(rtl ? 'ArrowRight' : 'ArrowLeft')
			for (let step = 0; step < 15; step++) {
				await page.keyboard.press(rtl ? 'ArrowLeft' : 'ArrowRight')
			}
			await page.keyboard.press(rtl ? 'ArrowRight' : 'ArrowLeft')

			const port = page.locator(PORT)
			await expect.poll(() => port.evaluate((element) => Math.abs(element.scrollLeft))).toBeGreaterThan(850)
			await expect(page.locator(HELD).first()).toBeAttached()
			await expect(page.getByText('Moved column c1 to position 16 of 32.', { exact: true })).toBeAttached()
			await expect(page.getByLabel('Committed column order')).toBeEmpty()

			await page.keyboard.press('Space')
			const expected = Array.from({ length: 31 }, (_, index) => `c${String(index)}`)
			expected.splice(1, 1)
			expected.splice(15, 0, 'c1')
			await expect(page.getByLabel('Committed column order')).toHaveText(expected.join(' '))
			await expect(page.getByText('Dropped column c1 at position 16 of 32.', { exact: true })).toBeAttached()
		})
	}

	test('marks a backward insertion and clears it over a pinned column', async ({ grid, page }) => {
		await grid.open(EXAMPLE)
		const port = page.locator(PORT)
		const marker = port.locator(INSERTION_EDGE)
		const y = await pickUp(page, false, '[data-slot="th"][data-column-id="c3"]')
		const previous = await boxOf(port.locator('[data-slot="th"][data-column-id="c2"]'))
		await page.mouse.move(previous.x + previous.width / 2, y, { steps: 6 })
		await expect(marker).toHaveAttribute('data-column-id', 'c2')
		await expect(marker).toHaveAttribute('data-column-drop-side', 'start')
		await port.evaluate((element) => {
			element.scrollLeft = 220
		})
		await expect(marker).toHaveAttribute('data-column-id', 'c4')
		await expect(marker).toHaveAttribute('data-column-drop-side', 'end')
		const pinned = await boxOf(port.locator('[data-slot="th"][data-column-id="c0"]'))
		await page.mouse.move(pinned.x + pinned.width / 2, y, { steps: 6 })
		await expect(marker).toHaveCount(0)
		await page.mouse.up()
		await expect(page.getByLabel('Committed column order')).toBeEmpty()
	})

	test('moves several keyboard steps when the virtualized tracks all fit', async ({ grid, page }) => {
		await page.setViewportSize({ width: 4000, height: 900 })
		await grid.open(EXAMPLE)
		const order = page.getByLabel('Committed column order')
		await order.locator('..').evaluate((fixture) => {
			fixture.style.maxWidth = 'none'
		})
		await expect.poll(() => page.locator(PORT).evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
		await pickUpWithKeyboard(page)
		for (let step = 0; step < 3; step++) {
			await page.keyboard.press('ArrowRight')
		}
		await page.keyboard.press('Space')

		await expect(order).toHaveText(/^c0 c2 c3 c4 c1 c5 /)
		await expect(page.getByText('Dropped column c1 at position 5 of 32.', { exact: true })).toBeAttached()
	})

	test('cancels a keyboard drag after its source leaves the window', async ({ grid, page }) => {
		await grid.open(EXAMPLE)
		// Start at c1 and move beyond the original viewport.
		const handle = await pickUpWithKeyboard(page)
		for (let step = 0; step < 12; step++) {
			await page.keyboard.press('ArrowRight')
		}
		await expect.poll(() => page.locator(PORT).evaluate((element) => element.scrollLeft)).toBeGreaterThan(700)
		await expect(page.locator(HELD).first()).toBeAttached()

		await page.keyboard.press('Escape')
		await expect(page.getByLabel('Committed column order')).toBeEmpty()
		await expect(page.locator(`${SOURCE}[data-column-dragging]`)).toHaveCount(0)
		await expect(handle).toBeFocused()
		await expect(page.getByText('Cancelled, column c1 is back at position 2 of 32.', { exact: true })).toBeAttached()
	})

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
			await expect(page.locator(INSERTION_EDGE)).toHaveCount(0)
		})
	}
})
