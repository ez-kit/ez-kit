import { columnWindowing } from '@ez-kit/data-grid-core'

import { getColumnGeometry } from '../../utils/column-window'
import { getRowDropOrder } from '../../utils/row-drop-order'

import type { DataTable, GridFeatures } from '../../types'

const TABLE = '[data-slot="table"]'
const ITEM_CELL = ':is([data-slot="th"], [data-slot="td"])[data-column-id]'
const ITEM_ROW = ':is(tr, [data-slot="tr"])'

type LogicalRow = { rowId: string } | { headerIndex: number }
export type LogicalCell = LogicalRow & { columnId: string }

export function logicalCellOf(root: HTMLElement, target: EventTarget | null): HTMLElement | null {
	if (!(target instanceof HTMLElement)) return null
	const cell = target.closest<HTMLElement>(ITEM_CELL)
	return cell?.closest(TABLE) === root ? cell : null
}

export function logicalAddressOf(cell: HTMLElement): LogicalCell | undefined {
	const columnId = cell.dataset.columnId
	const row = cell.closest<HTMLElement>(ITEM_ROW)
	if (columnId === undefined || !row) return
	if (row.dataset.rowId !== undefined) return { rowId: row.dataset.rowId, columnId }
	const grid = cell.closest<HTMLElement>(TABLE)
	const index = grid ? headerRows(grid).indexOf(row) : -1
	return index < 0 ? undefined : { headerIndex: index, columnId }
}

function headerRows(root: HTMLElement): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="thead"] ${ITEM_ROW}`)).filter(
		(row) => row.closest(TABLE) === root,
	)
}

function columnIndex<TRow extends object>(table: DataTable<GridFeatures, TRow>, cell: HTMLElement): number | undefined {
	if (cell.hasAttribute('aria-colindex')) return Number(cell.getAttribute('aria-colindex')) - 1
	const index = getColumnGeometry(table).byId.get(cell.dataset.columnId ?? '')?.index
	if (index !== undefined || cell.dataset.slot !== 'th') return index
	// A grouped header in a row-only window has no leaf ID or column index. Its
	// preceding header spans still describe a complete, unwindowed column order.
	let offset = 0
	for (
		let sibling = cell.previousElementSibling;
		sibling instanceof HTMLElement;
		sibling = sibling.previousElementSibling
	) {
		if (sibling.matches(ITEM_CELL)) offset += columnSpan(sibling)
	}
	return offset
}

function columnSpan(cell: HTMLElement): number {
	return Number(cell.getAttribute('aria-colspan') ?? cell.getAttribute('colspan') ?? 1)
}

function sameItem<TRow extends object>(
	table: DataTable<GridFeatures, TRow>,
	cell: HTMLElement,
	columnId: string,
): boolean {
	if (cell.dataset.columnId === columnId) return true
	const span = columnSpan(cell)
	// A group fragment can cover one visible track, still addressed by its leaf ID.
	if (span < 2 && cell.dataset.slot !== 'th') return false
	const first = columnIndex(table, cell)
	const index = getColumnGeometry(table).byId.get(columnId)?.index
	return first !== undefined && index !== undefined && index >= first && index < first + span
}

export function findLogicalCell<TRow extends object>(
	root: HTMLElement,
	table: DataTable<GridFeatures, TRow>,
	target: LogicalCell,
): HTMLElement | null {
	const row =
		'rowId' in target
			? Array.from(root.querySelectorAll<HTMLElement>(`${ITEM_ROW}[data-row-id]`)).find(
					(candidate) => candidate.dataset.rowId === target.rowId && candidate.closest(TABLE) === root,
				)
			: headerRows(root)[target.headerIndex]
	if (!row) return null
	return (
		Array.from(row.querySelectorAll<HTMLElement>(ITEM_CELL)).find(
			(cell) => cell.closest(TABLE) === root && sameItem(table, cell, target.columnId),
		) ?? null
	)
}

export function logicalMove<TRow extends object>(
	root: HTMLElement,
	table: DataTable<GridFeatures, TRow>,
	cell: HTMLElement,
	key: string,
	all: boolean,
	rtl: boolean,
): LogicalCell | undefined {
	const currentRow = cell.closest<HTMLElement>(ITEM_ROW)
	if (!currentRow) return
	const headers = headerRows(root)
	const rows = getRowDropOrder(table)
	const rowId = currentRow.dataset.rowId
	const rowIndex =
		rowId === undefined ? headers.indexOf(currentRow) : headers.length + rows.findIndex((row) => row.id === rowId)
	if (rowIndex < 0 || (rowId !== undefined && rowIndex < headers.length)) return

	const { columns } = getColumnGeometry(table)
	const currentColumn = columnIndex(table, cell)
	if (currentColumn === undefined || !Number.isInteger(currentColumn)) return
	const next = columnWindowing.moveCellIndex({
		rowIndex,
		columnIndex: currentColumn,
		columnSpan: columnSpan(cell),
		rowCount: headers.length + rows.length,
		columnCount: columns.length,
		key,
		all,
		rtl,
	})
	if (!next) return
	const { rowIndex: targetRow } = next
	const columnId = columns[next.columnIndex]?.id
	if (columnId === undefined) return
	const targetRowId = rows[targetRow - headers.length]?.id
	if (targetRowId !== undefined) return { rowId: targetRowId, columnId }
	return targetRow < headers.length ? { headerIndex: targetRow, columnId } : undefined
}
