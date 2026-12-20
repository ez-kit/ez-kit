import { expect, test } from '../../../fixtures'

import type { Locator } from '@playwright/test'

const PORT = '[data-scrollport~="y"]'

function viewport(port: Locator) {
	return port.evaluate((element) => {
		const header = element.querySelector('thead')
		if (!header) throw new Error('Missing sticky header')
		const top = header.getBoundingClientRect().bottom
		const first = [...element.querySelectorAll<HTMLElement>('[data-row-id][data-virtual="row"]')].find(
			(row) => row.getBoundingClientRect().bottom > top + 1,
		)
		if (!first) throw new Error('Missing visible row')
		return {
			row: first.dataset.rowId,
			offset: first.getBoundingClientRect().top - top,
			scrollTop: element.scrollTop,
			maximum: element.scrollHeight - element.clientHeight,
		}
	})
}

for (const change of ['resizing', 'replacing data', 'resizing near the end', 'prepending a row'] as const) {
	test(`keeps the leading measured row at its offset after ${change}`, async ({ grid, page }) => {
		await grid.open('virtualized-interactions')
		const port = page.locator(PORT)
		const first = port.locator('[data-row-id="r0"]')
		await expect
			.poll(() => first.evaluate((row) => row.style.getPropertyValue('--dg-virtual-row-min-height')))
			.not.toBe('')

		// Visit the preceding rows so their real heights differ from the estimates used after a reset.
		for (let top = 150; top <= 1500; top += 150) {
			await port.evaluate(async (element, offset) => {
				element.scrollTo({ top: offset, behavior: 'instant' })
				for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame)
			}, top)
		}
		if (change === 'resizing near the end') {
			await port.evaluate(async (element) => {
				element.scrollTo({ top: element.scrollHeight - element.clientHeight - 100, behavior: 'instant' })
				for (let frame = 0; frame < 5; frame++) await new Promise(requestAnimationFrame)
			})
		}
		const before = await viewport(port)
		if (change === 'replacing data') {
			await page.getByRole('button', { name: 'Replace data' }).click()
		} else if (change === 'prepending a row') {
			await page.getByRole('button', { name: 'Prepend row' }).click()
		} else {
			await page.locator('[data-slot="grid-root"]').evaluate((root) => {
				if (!root.parentElement) throw new Error('Missing grid container')
				root.parentElement.style.width = '345px'
			})
		}
		await expect.poll(async () => (await viewport(port)).scrollTop).not.toBe(before.scrollTop)
		if (change === 'resizing near the end') {
			await expect.poll(async () => (await viewport(port)).scrollTop).toBeGreaterThan(before.maximum)
		}
		await expect.poll(async () => (await viewport(port)).row).toBe(before.row)
		await expect.poll(async () => Math.abs((await viewport(port)).offset - before.offset)).toBeLessThan(1.1)
	})
}
