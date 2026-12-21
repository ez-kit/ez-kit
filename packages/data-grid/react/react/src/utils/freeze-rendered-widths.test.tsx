import { createColumns } from '@ez-kit/data-grid-core'
import { act, fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DataGrid } from '../data-grid/data-grid'
import { renderWithComponents, TEST_FEATURES } from '../test-utils'
import { useDataGrid } from '../use-data-grid'

import { freezeRenderedWidths } from './freeze-rendered-widths'

import type { DataTable, GridFeatures } from '../types'
import type { ColumnResizeMode } from '@ez-kit/data-grid-core'
import type { ColumnSizingState, Updater } from '@tanstack/table-core'

function setup(gridTemplateColumns?: string) {
	const scrollport = document.createElement('div')
	scrollport.dataset.scrollport = 'x y'
	Object.defineProperty(scrollport, 'clientWidth', { value: 150 })
	const tableElement = document.createElement('table')
	tableElement.dataset.slot = 'table'
	const thead = tableElement.createTHead()
	thead.dataset.slot = 'thead'
	const group = thead.insertRow()
	const placeholder = group.insertCell()
	placeholder.dataset.slot = 'th'
	placeholder.dataset.columnId = 'c0'
	vi.spyOn(placeholder, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 10, 0))
	const row = thead.insertRow()
	row.dataset.slot = 'tr'
	if (gridTemplateColumns) row.style.gridTemplateColumns = gridTemplateColumns
	const cell = row.insertCell()
	cell.dataset.slot = 'th'
	cell.dataset.columnId = 'c0'
	vi.spyOn(cell, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 130, 0))
	scrollport.append(tableElement)
	document.body.append(scrollport)

	const c0 = { id: 'c0', columnDef: { meta: {} }, getIsPinned: () => false, getSize: () => 130 }
	const c1 = {
		id: 'c1',
		columnDef: { meta: { width: { min: 70 } } },
		getIsPinned: () => false,
		getSize: () => 150,
	}
	const c2 = {
		id: 'c2',
		columnDef: { meta: { width: { default: 100 } } },
		getIsPinned: () => false,
		getSize: () => 100,
	}
	const columns = [c0, c1, c2]
	const state: { columnSizing: ColumnSizingState } = { columnSizing: {} }
	const table = {
		store: { state },
		getStartVisibleLeafColumns: () => [],
		getCenterVisibleLeafColumns: () => columns,
		getEndVisibleLeafColumns: () => [],
		getVisibleLeafColumns: () => columns,
		setColumnSizing: (updater: Updater<ColumnSizingState>) => {
			state.columnSizing = typeof updater === 'function' ? updater(state.columnSizing) : updater
		},
	} as unknown as DataTable<GridFeatures, object>
	return { table, cell, state }
}

afterEach(() => {
	document.body.replaceChildren()
	vi.restoreAllMocks()
})

describe('resize width freezing', () => {
	it('freezes flexible tracks even at their initial size and uses the floor for an absent overflow header', () => {
		const { table, cell, state } = setup()
		expect(freezeRenderedWidths(table, cell)).toEqual({ c0: 130, c1: 70 })
		expect(state.columnSizing).toEqual({ c0: 130, c1: 70 })
	})

	it('uses the browser-resolved template for unmounted columns when its numbers are available', () => {
		const { table, cell, state } = setup('130px 70.125px 100px')
		expect(freezeRenderedWidths(table, cell)).toEqual({ c0: 130, c1: 70.13 })
		expect(state.columnSizing).toEqual({ c0: 130, c1: 70.13 })
	})
})

const DATA = [{ first: 'first', second: 'second' }]
const COLUMNS = createColumns<(typeof DATA)[number]>([
	{ accessorKey: 'first', header: 'First' },
	{ accessorKey: 'second', header: 'Second' },
])

function ControlledGrid({ mode }: { mode: ColumnResizeMode }) {
	const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({})
	const table = useDataGrid({
		features: TEST_FEATURES,
		data: DATA,
		columns: COLUMNS,
		state: { columnSizing },
		resizing: { mode, onChange: setColumnSizing },
	})
	return (
		<>
			<output data-testid='controlled-sizes'>{JSON.stringify(columnSizing)}</output>
			<DataGrid table={table} />
		</>
	)
}

it.each(['onChange', 'onEnd'] as const)('starts %s drag from reported widths after controlled render', (mode) => {
	const { container } = renderWithComponents(<ControlledGrid mode={mode} />)
	const first = container.querySelector('[data-slot="th"][data-column-id="first"]')
	const second = container.querySelector('[data-slot="th"][data-column-id="second"]')
	const handle = first?.querySelector('[data-slot="column-resizer"]')
	if (!first || !second || !handle) throw new Error('Expected both headers and the first resize handle')
	vi.spyOn(first, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 250, 0))
	vi.spyOn(second, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 0))
	const sizes = () => JSON.parse(screen.getByTestId('controlled-sizes').textContent) as object

	act(() => {
		fireEvent.mouseDown(handle, { clientX: 250 })
	})
	expect(sizes()).toEqual({ first: 250, second: 200 })
	act(() => {
		fireEvent.mouseMove(document, { clientX: 270 })
	})
	expect(sizes()).toEqual({ first: mode === 'onChange' ? 270 : 250, second: 200 })
	act(() => {
		fireEvent.mouseUp(document, { clientX: 270 })
	})
	expect(sizes()).toEqual({ first: 270, second: 200 })
})
