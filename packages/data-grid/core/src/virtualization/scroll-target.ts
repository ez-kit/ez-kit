import { getColumnGeometry } from '../column-windowing'
import { getRowDropOrder } from '../features/ordering/row-display-order'
import { GridDirection } from '../types'

import type { ScrollRequest } from './scroll-commands'

type ScrollModel<TRow> = Parameters<typeof getColumnGeometry>[0] & {
	grid: { direction: GridDirection }
	store: { state: { rowPinning?: unknown } }
	options: { enableRowPinning?: boolean | ((row: TRow) => boolean) }
	getRowModel: () => { rows: readonly TRow[] }
	getCenterRows: () => readonly TRow[]
}

/** Resolve both targets atomically and retain the model inputs for pending scroll corrections. */
export function resolveScrollTarget<TRow extends { id: string }>(table: ScrollModel<TRow>, request: ScrollRequest) {
	const rows = table.getRowModel().rows
	const { rowPinning } = table.store.state
	const { direction } = table.grid
	const geometry = getColumnGeometry(table)
	const row = request.row && getRowDropOrder(table).find((candidate) => candidate.id === request.row?.id)
	const column = request.column && geometry.byId.get(request.column.id)
	if ((request.row && !row) || (request.column && !column)) return
	return {
		geometry,
		column,
		rowIndex: row ? (table.options.enableRowPinning ? table.getCenterRows() : rows).indexOf(row) : -1,
		rtl: direction === GridDirection.Rtl,
		isCurrent: () =>
			table.getRowModel().rows === rows &&
			getColumnGeometry(table) === geometry &&
			table.store.state.rowPinning === rowPinning &&
			table.grid.direction === direction,
	}
}
