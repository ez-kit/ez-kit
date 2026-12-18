import { canMoveColumn, ColumnMoveDirection, ColumnMoveScope } from './ordering'

import type { ColumnOrderingTable } from './ordering'

type VisualLeafTable<TColumn> = {
	getStartVisibleLeafColumns: () => readonly TColumn[]
	getCenterVisibleLeafColumns: () => readonly TColumn[]
	getEndVisibleLeafColumns: () => readonly TColumn[]
}

type VisualColumnOrderingTable = ColumnOrderingTable &
	VisualLeafTable<{ id: string }> & {
		store: { state: { columnVisibility: unknown; columnPinning: unknown } }
	}

export type ColumnMoveCapabilities = { start: boolean; end: boolean }

type ColumnOrderModel = {
	columns: unknown
	visibility: unknown
	pinning: unknown
	options: object | undefined
	moves: Map<ColumnMoveScope, Map<string, ColumnMoveCapabilities>>
	visualIndices?: Map<string, number>
}

const models = /* @__PURE__ */ new WeakMap<object, ColumnOrderModel>()

/** Cache only the inputs read by column ordering; unrelated editing/selection writes reuse it.
 * The leaf model includes definition, order and grouping changes. Options are a separate channel.
 */
function modelOf(table: VisualColumnOrderingTable, options: object | undefined): ColumnOrderModel {
	const columns = table.getAllLeafColumns()
	const { columnVisibility: visibility, columnPinning: pinning } = table.store.state
	let model = models.get(table)
	if (
		model?.columns !== columns ||
		model.visibility !== visibility ||
		model.pinning !== pinning ||
		model.options !== options
	) {
		model = { columns, visibility, pinning, options, moves: new Map() }
		models.set(table, model)
	}
	return model
}

/** Preserve Core's move rules, evaluating each column/scope only once per relevant model. */
function getColumnMoveCapabilities(
	table: VisualColumnOrderingTable,
	columnId: string,
	scope: ColumnMoveScope = ColumnMoveScope.Visible,
	options?: object,
): ColumnMoveCapabilities {
	const model = modelOf(table, options)
	let moves = model.moves.get(scope)
	if (!moves) {
		moves = new Map()
		model.moves.set(scope, moves)
	}
	let result = moves.get(columnId)
	if (!result) {
		result = {
			start: canMoveColumn(table, columnId, ColumnMoveDirection.Start, scope),
			end: canMoveColumn(table, columnId, ColumnMoveDirection.End, scope),
		}
		moves.set(columnId, result)
	}
	return result
}

/** One shared visual index map instead of a scan and array allocation per header notification. */
function getColumnVisualIndex(table: VisualColumnOrderingTable, columnId: string, options?: object): number {
	const model = modelOf(table, options)
	model.visualIndices ??= new Map(getVisualLeafColumns(table).map((column, index) => [column.id, index]))
	return model.visualIndices.get(columnId) ?? -1
}

/**
 * The visible leaf columns in the order they are actually laid out: start-pinned,
 * then centre, then end-pinned.
 *
 * Use this — never `table.getVisibleLeafColumns()` — wherever the *order* matters.
 * Despite the name, TanStack's `getVisibleLeafColumns()` is
 * `getAllLeafColumns().filter(visible)`: it keeps the **declaration** order and
 * ignores pinning entirely, while every rendered row (`row.getVisibleCells()`) and
 * every header group is `[...start, ...centre, ...end]`.
 *
 * The two agree only while the pinned columns happen to sit at the declaration
 * order's own extremes — the default, with a selection column first and an actions
 * column last, which is why this went unnoticed. Pin any other column and the
 * orders diverge: cells land in the wrong `grid-template-columns` track, so they
 * take a neighbour's width, and the sticky offsets (`getStart` / `getAfter`, which
 * are computed within a pin group and therefore in visual order) no longer match
 * the widths on screen — two end-pinned columns end up overlapping or gapped by
 * exactly the difference between their declared sizes.
 */
function getVisualLeafColumns<TColumn extends { id: string }>(table: VisualLeafTable<TColumn>): TColumn[] {
	// `getStart…` / `getEnd…` are v9's names for v8's `getLeft…` / `getRight…`, and the positions
	// they group by are `'start'` / `'end'` for the same reason: the axis flips under RTL, so the
	// pinned edge is inline-start / inline-end, not left / right.
	return [
		...table.getStartVisibleLeafColumns(),
		...table.getCenterVisibleLeafColumns(),
		...table.getEndVisibleLeafColumns(),
	]
}

/** Column order projections and move capabilities shared by grid renderers. */
export const columnOrderModel = {
	getColumnMoveCapabilities,
	getColumnVisualIndex,
	getVisualLeafColumns,
} as const
