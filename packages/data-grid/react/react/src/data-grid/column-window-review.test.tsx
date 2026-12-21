import { createColumns, createTable } from '@ez-kit/data-grid-core'
import { act, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { prepareDataGridTable } from '../prepare-table'
import { renderWithComponents, TEST_FEATURES } from '../test-utils'
import { getColumnLayoutCSS } from '../utils/column-size-vars'

import { DataGrid } from './data-grid'

import type { GridFeatures } from '../types'
import type { GridDirection } from '@ez-kit/data-grid-core'

const CONTENT = { value: 'sample' }
const LEAVES = Array.from({ length: 10 }, (_, index) => ({
	id: `c${String(index)}`,
	accessorFn: (row: typeof CONTENT) => row.value,
	header: `Column ${String(index)}`,
	width: 100,
}))

function columns() {
	return createColumns<typeof CONTENT>([
		{
			id: 'g0',
			header: 'First group',
			footer: 'First total',
			columns: [{ id: 'start', accessorFn: (row) => row.value, header: 'Start', width: 80 }, ...LEAVES.slice(0, 5)],
		},
		{
			id: 'g1',
			header: 'Second group',
			footer: 'Second total',
			columns: [...LEAVES.slice(5), { id: 'end', accessorFn: (row) => row.value, header: 'End', width: 60 }],
		},
	])
}

function makeTable(direction: GridDirection) {
	const table = prepareDataGridTable(
		createTable<GridFeatures, typeof CONTENT>({
			features: TEST_FEATURES,
			data: [CONTENT],
			columns: columns(),
			pinning: { column: true },
			visibility: true,
			initialState: { columnPinning: { start: ['start'], end: ['end'] } },
			virtualization: { column: { overscan: 0 } },
			direction,
		}),
	)
	return table
}

function renderGrid(direction: GridDirection) {
	const table = makeTable(direction)
	const { container } = renderWithComponents(<DataGrid table={table} />)
	const viewport = container.querySelector<HTMLElement>('[data-scrollport~="x"]')
	if (!viewport) throw new Error('Expected to find the current scrollport')
	Object.defineProperties(viewport, {
		clientWidth: { value: 440 },
		scrollWidth: { get: () => table.getVisibleLeafColumns().reduce((sum, column) => sum + column.getSize(), 0) },
		scrollTo: {
			value: ({ left }: ScrollToOptions) => {
				if (left !== undefined) viewport.scrollLeft = left
			},
		},
	})
	const scrollTo = (offset: number) =>
		fireEvent.scroll(viewport, { target: { scrollLeft: direction === 'rtl' ? -offset : offset } })
	return { table, container, viewport, scrollTo }
}

describe('horizontal window geometry in the grid', () => {
	it.each(['ltr', 'rtl'] as const)(
		'preserves leading partial columns when preceding tracks disappear in %s',
		(direction) => {
			const { table, container, viewport, scrollTo } = renderGrid(direction)
			scrollTo(412)
			expect(container.querySelector('tbody [data-column-id="c4"]')).not.toBeNull()
			act(() => {
				table.getColumn('c0')?.toggleVisibility(false)
			})
			expect(viewport.scrollLeft).toBe(direction === 'rtl' ? -312 : 312)
			expect(container.querySelector('tbody [data-column-id="c4"]')).not.toBeNull()
		},
	)

	it('uses the same width properties on non-layout writes and refreshes on visibility or backing widths', () => {
		const table = makeTable('ltr')
		const before = getColumnLayoutCSS(table)
		table.setRowSelection({})
		expect(getColumnLayoutCSS(table)).toBe(before)
		table.setColumnSizing({ c1: 124 })
		const resized = getColumnLayoutCSS(table)
		expect(resized).not.toBe(before)
		expect(resized.sizeVars).toMatchObject({ '--col-c1-size': '124', '--dg-table-min-width': '1164px' })
		table.getColumn('c0')?.toggleVisibility(false)
		const hidden = getColumnLayoutCSS(table)
		expect(hidden).not.toBe(resized)
		expect(hidden.sizeVars).toMatchObject({ '--dg-table-min-width': '1064px' })
	})
})
