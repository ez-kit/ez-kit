import { boxOf, expect, test as base } from '../../../fixtures'

import type { Page } from '@playwright/test'

const test = base.extend<{ errors: string[] }>({
	errors: async ({ page }, use) => {
		const errors: string[] = []
		page.on('pageerror', (error) => errors.push(error.message))
		page.on('console', (message) => {
			if (
				/hydrat|cannot be a child|cell count must match|at least one Column with the isRowHeader/i.test(message.text())
			) {
				errors.push(message.text())
			}
		})
		await use(errors)
		expect(errors).toEqual([])
	},
})

const portOf = (page: Page) => page.locator('[data-scrollport~="x"]')
const headerOf = (page: Page, id: string) => page.locator(`[data-slot="thead"] [data-column-id="${id}"]`).last()
const rowOf = (page: Page, id: string) => page.locator(`[data-slot="tbody"] [data-row-id="${id}"]`)
const cellsOf = (page: Page, row = 'r0') => rowOf(page, row).locator('[data-slot="td"]')

async function open(page: Page, kit: string, params: Record<string, string> = {}) {
	await page.goto(
		`/examples/${kit}/virtualized-columns?${new URLSearchParams({ theme: 'light', exact: '1', ...params }).toString()}`,
	)
	await expect(page.locator('[data-testid="column-window-fixture"]')).toBeAttached()
	if (params.hidden !== '1') await expect(portOf(page)).toBeVisible()
}

async function scrollTo(page: Page, x: number, y = 0) {
	await portOf(page).evaluate(
		(element, [left, top]) => {
			element.scrollTo({ left, top, behavior: 'instant' })
		},
		[x, y] as const,
	)
}

async function settle(page: Page) {
	await page.evaluate(
		() =>
			new Promise<void>((done) => {
				requestAnimationFrame(() => {
					requestAnimationFrame(() => {
						done()
					})
				})
			}),
	)
}

function expectedTexts(first: number, last: number, row = 'r0') {
	return [
		`${row}:start`,
		...Array.from({ length: last - first + 1 }, (_, index) => `${row}:c${String(first + index)}`),
		`${row}:end`,
	]
}

for (const rtl of [false, true]) {
	test(`mounts the half-open center range with pinned edges in ${rtl ? 'RTL' : 'LTR'}`, async ({
		page,
		kit,
		errors,
	}) => {
		await open(page, kit, { rtl: rtl ? '1' : '0' })
		await expect(cellsOf(page)).toHaveText(expectedTexts(0, 6))
		await expect(page.locator('[data-slot="tbody"][data-virtualized="true"]')).toHaveCount(0)
		await expect(portOf(page)).toHaveCount(1)
		await expect.poll(() => portOf(page).evaluate((port) => [port.clientWidth, port.scrollWidth])).toEqual([540, 2140])

		const direction = rtl ? -1 : 1
		await scrollTo(page, 400 * direction)
		await expect(cellsOf(page)).toHaveText(expectedTexts(1, 10))
		await expect(headerOf(page, 'c0')).toHaveCount(0)
		await expect(headerOf(page, 'c4')).toHaveAttribute('aria-colindex', '6')
		await expect(headerOf(page, 'end')).toHaveAttribute('aria-colindex', '22')
		await expect(page.locator('[data-slot="table"]')).toHaveAttribute('aria-colcount', '22')
		const pin = await boxOf(headerOf(page, 'start'))
		const viewport = await boxOf(portOf(page))
		expect(Math.abs(rtl ? viewport.x + viewport.width - pin.x - pin.width : pin.x - viewport.x)).toBeLessThanOrEqual(1)
		if (kit === 'heroui') await expect(rowOf(page, 'r0')).toHaveAccessibleName('r0:start')

		await scrollTo(page, 401 * direction)
		await expect(cellsOf(page)).toHaveText(expectedTexts(1, 11))
		await scrollTo(page, 1600 * direction)
		await expect(cellsOf(page)).toHaveText(expectedTexts(13, 19))
		await expect(cellsOf(page).getByText('r0:c19', { exact: true })).toBeVisible()
		expect(errors).toEqual([])
	})
}

test('preserves the first intersecting column while preceding columns disappear', async ({ page, kit, errors }) => {
	await open(page, kit, { columns: '64', controls: '1' })
	await scrollTo(page, 4040)
	await expect(headerOf(page, 'c40')).toBeAttached()
	const anchor = await boxOf(headerOf(page, 'c40'))
	await page.getByRole('button', { name: 'Hide c0', exact: true }).click()
	await expect.poll(() => portOf(page).evaluate((port) => port.scrollLeft)).toBe(3940)
	const retained = await boxOf(headerOf(page, 'c40'))
	expect(Math.abs(anchor.x - retained.x)).toBeLessThanOrEqual(1)

	await page.getByRole('button', { name: 'Hide c40', exact: true }).click()
	await expect(headerOf(page, 'c40')).toHaveCount(0)
	const neighbor = await boxOf(headerOf(page, 'c41'))
	expect(Math.abs(anchor.x - neighbor.x)).toBeLessThanOrEqual(1)
	expect(errors).toEqual([])
})

test('bounds cell mounts and leaves an unchanged range at rest', async ({ page, kit, errors }) => {
	await page.addInitScript(() => {
		Object.assign(window, { gridMetrics: { rowIds: 0, accessorCalls: 0, rendererCalls: 0 } })
	})
	async function measure(columns: string) {
		await open(page, kit, { columns, pins: 'off' })
		await scrollTo(page, 414)
		await expect(headerOf(page, 'c0')).toHaveCount(0)
		await expect(cellsOf(page)).toHaveCount(12)
		await settle(page)
		if (kit === 'heroui') await expect(rowOf(page, 'r0')).toHaveAccessibleName('r0:c1')
		const readRenders = () =>
			page.evaluate(() => (window as Window & { gridMetrics?: { rendererCalls: number } }).gridMetrics?.rendererCalls)
		const before = await readRenders()
		expect(before).toBeGreaterThan(0)
		await scrollTo(page, 415)
		await settle(page)
		expect(await readRenders()).toBe(before)
		return page.locator('[data-slot="tbody"] [data-row-id] [data-slot="td"]').count()
	}
	const small = await measure('30')
	const large = await measure('300')
	expect(small).toBe(240)
	expect(large).toBe(small)
	expect(errors).toEqual([])
})

test('matches ordinary header, body and footer edges with mixed grouped tracks', async ({ page, kit, errors }) => {
	async function measure(mode: string) {
		await open(page, kit, { mixed: '1', grouped: '1', mode })
		await scrollTo(page, 530)
		await expect(headerOf(page, 'c8')).toBeVisible()
		await settle(page)
		const header = await boxOf(headerOf(page, 'c8'))
		const cell = await boxOf(cellsOf(page).filter({ hasText: /^r0:c8$/ }))
		const footer = await boxOf(page.locator('[data-slot="tfoot"] [data-slot="td"]').filter({ hasText: /^Total c8$/ }))
		const extent = await portOf(page).evaluate((port) => port.scrollWidth)
		return { header, cell, footer, extent }
	}

	const ordinary = await measure('off')
	const windowed = await measure('columns')
	for (const box of ['header', 'cell', 'footer'] as const) {
		expect(Math.abs(windowed[box].x - ordinary[box].x)).toBeLessThanOrEqual(1)
		expect(Math.abs(windowed[box].width - ordinary[box].width)).toBeLessThanOrEqual(1)
	}
	expect(Math.abs(windowed.extent - ordinary.extent)).toBeLessThanOrEqual(1)
	expect(errors).toEqual([])
})

test('updates a hidden grid on reveal, fits all tracks and keeps its scrollport through toggles', async ({
	page,
	kit,
	errors,
}) => {
	await open(page, kit, { hidden: '1', controls: '1' })
	await page.getByRole('button', { name: 'Show grid', exact: true }).click()
	await expect(cellsOf(page)).toHaveText(expectedTexts(0, 6))
	await portOf(page).evaluate((port) => {
		port.dataset.originalPort = 'true'
	})

	await page.getByRole('button', { name: 'Widen', exact: true }).click()
	await expect(cellsOf(page)).toHaveText(expectedTexts(0, 19))
	await expect.poll(() => portOf(page).evaluate((port) => port.scrollWidth - port.clientWidth)).toBe(0)
	await page.getByRole('button', { name: 'Narrow', exact: true }).click()
	await expect(cellsOf(page)).toHaveText(expectedTexts(0, 6))

	for (let cycle = 0; cycle < 10; cycle++) {
		await page.getByRole('button', { name: 'Toggle column window', exact: true }).click()
		await expect(cellsOf(page)).toHaveCount(cycle % 2 === 0 ? 22 : 9)
		await expect(portOf(page)).toHaveAttribute('data-original-port', 'true')
	}
	expect(errors).toEqual([])
})

test('holds row and column DOM bounds throughout diagonal scrolling', async ({ page, kit, errors }) => {
	await open(page, kit, { rows: '10000', columns: '200', mode: 'both' })
	const mountedRows = page.locator('[data-slot="tbody"] [data-row-id]')
	const positions = [
		{ x: 10_400, y: 240_000, column: 'c104' },
		{ x: 20_000, y: 500_000, column: 'c199', lastRow: 'r9999' },
		{ x: 0, y: 0, column: 'c0', lastRow: 'r0' },
	]
	for (const { x, y, column, lastRow } of positions) {
		await scrollTo(page, x, y)
		await expect(headerOf(page, column)).toBeVisible()
		if (lastRow !== undefined) await expect(rowOf(page, lastRow)).toBeAttached()
		await settle(page)
		const projection = await mountedRows.evaluateAll(
			(rows, columnId) =>
				rows.map((row) => ({
					id: row.getAttribute('data-row-id'),
					value: row.querySelector(`[data-column-id="${columnId}"]`)?.textContent.trim(),
					cells: row.querySelectorAll('[data-slot="td"]').length,
				})),
			column,
		)
		expect(projection.length).toBeGreaterThan(0)
		expect(projection.length).toBeLessThanOrEqual(22)
		for (const { id, value, cells } of projection) {
			expect(value).toBe(`${id ?? ''}:${column}`)
			expect(cells).toBeLessThanOrEqual(13)
		}
	}
	expect(errors).toEqual([])
})

test('places the bottom pinned band directly above the sticky footer on both axes', async ({ page, kit, errors }) => {
	await open(page, kit, { rows: '100', mode: 'both', pinRows: '1' })
	await scrollTo(page, 650, 1800)
	const pinned = rowOf(page, 'r99')
	const footer = page.locator('[data-slot="tfoot"]')
	await expect(pinned).toHaveAttribute('data-pinned', 'bottom')
	await expect(footer).toBeVisible()
	await expect
		.poll(async () => {
			const rowBox = await boxOf(pinned)
			const footerBox = await boxOf(footer)
			return Math.abs(rowBox.y + rowBox.height - footerBox.y)
		})
		.toBeLessThanOrEqual(1)
	expect(errors).toEqual([])
})

test('keeps grid-owned cells, one live kit row root and its forwarded ref in custom composition', async ({
	page,
	grid,
	errors,
}) => {
	await grid.open('virtualized-composed')
	const custom = rowOf(page, 'r0')
	await expect(custom).toHaveCount(1)
	await expect(custom).toHaveAttribute('data-custom-root', 'r0')
	await expect(custom).toHaveAttribute('data-row-ref', 'attached')
	await expect(custom.locator('strong')).toHaveText('r0:c0')
	await expect(rowOf(page, 'r1')).not.toHaveAttribute('data-custom-root')
	await custom.locator('strong').click()
	await expect(custom).toHaveAttribute('data-row-clicks', '1')

	await scrollTo(page, 1400, 0)
	await expect(custom.locator('strong')).toHaveCount(0)
	await expect(custom.getByText('r0:c12', { exact: true })).toBeVisible()
	await scrollTo(page, 0, 5700)
	await expect(custom).toHaveCount(0)
	await scrollTo(page, 0, 0)
	await expect(custom).toHaveCount(1)
	await expect(custom).toHaveAttribute('data-row-ref', 'attached')
	expect(errors).toEqual([])
})
