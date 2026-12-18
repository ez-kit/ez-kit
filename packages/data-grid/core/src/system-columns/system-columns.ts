import { normalizeColumnAlign, normalizeColumnPinning, normalizeColumnWidth } from '../column/normalize'
import { ColumnPinSide, SystemColumnType } from '../column/types'
import { mappedColumnId, visitMappedColumns } from '../column/visit-mapped-columns'
import { getActionsColumnSize, RowActionsPlacement } from '../features/row-actions'
import { setIfDefined } from '../utils/set-if-defined'

import type { MappedColumnDef, SystemColumnDef } from '../column/types'
import type { TableFeatures } from '@tanstack/table-core'

/** Identifier constants for auto-injected system columns. */
export const SELECTION_COLUMN_ID = '__selection__'
export const EXPAND_COLUMN_ID = '__expand__'
export const ACTIONS_COLUMN_ID = '__actions__'
export const GROUP_COLUMN_ID = '__group__'
export const DRAG_COLUMN_ID = '__drag__'

type SystemColumnsOptions = {
	/**
	 * Row dragging — row ordering on **and** a drag adapter bound. Core cannot see the adapter,
	 * which is a React-layer fact, so the caller resolves both halves into this one flag.
	 */
	rowDrag: boolean
	selection: boolean
	expanding: boolean
	editing: boolean
	deleting: boolean
	/** Row pinning — its menu lives in the actions column alongside edit / delete. */
	pinning: boolean
	/**
	 * Row reordering — like row pinning it has no column of its own: its two entries join the
	 * actions cell, so an ordering-only grid still gets that column.
	 */
	ordering: boolean
	/**
	 * Row grouping — unlike row pinning and ordering this *does* get a column of its own, because
	 * it has something to render rather than a menu entry to contribute: a group row's label, its
	 * descendant count and its chevron need a cell, and there is nowhere else to put them.
	 */
	grouping: boolean
	/**
	 * Whether an inline creating row can appear (`creating.mode` is `'row'` or `'pin-row'`).
	 *
	 * Its save / cancel pair is rendered in the actions cell, so a grid whose only row-level
	 * feature is `creating` still needs the column — without it the draft row has no way to
	 * commit.
	 */
	creating: boolean
	/** Defaults to {@link RowActionsPlacement.Inline}. */
	rowActionsPlacement?: RowActionsPlacement
	/**
	 * Whether `rowActions.actions` was supplied.
	 *
	 * Required, like `editing` / `deleting` / `pinning` and unlike `rowActionsPlacement?`: those
	 * three decide whether the column exists at all and this is a fourth such feature — a grid
	 * whose only per-row action is a custom one still needs the column, and its entries still
	 * need the overflow trigger's width reserved. `rowActionsPlacement` has an honest default
	 * (Inline); "does the consumer supply actions?" has none, and silently defaulting it to
	 * false is exactly how the option went missing before.
	 */
	customRowActions: boolean
	/** Presentation of the `__drag__` column, from `ordering.row.column`. */
	rowDragColumn?: SystemColumnDef<TableFeatures>
	/** Presentation of the `__selection__` column, from `selection.column`. */
	selectionColumn?: SystemColumnDef<TableFeatures>
	/** Presentation of the `__expand__` column, from `expanding.column`. */
	expandingColumn?: SystemColumnDef<TableFeatures>
	/** Presentation of the `__group__` column, from `grouping.column`. */
	groupingColumn?: SystemColumnDef<TableFeatures>
	/** Presentation of the `__actions__` column, from `rowActions.column`. */
	rowActionsColumn?: SystemColumnDef<TableFeatures>
}

/**
 * Builds the final column list:
 * [__drag__, __selection__, __expand__, __group__, ...user columns, __actions__]
 *
 * System columns contain no cell renderers (framework-agnostic stubs).
 * The React layer renders them based on meta.systemColumnType.
 *
 * Row pinning has no column of its own: its menu is one more action in the
 * `__actions__` cell, so a pinning-only grid still gets that column.
 */
/** Default width of the single-control system columns (grip, checkbox, chevron). */
const NARROW_SYSTEM_COLUMN_SIZE = 44

/**
 * Default width of the `__group__` column.
 *
 * Wider than the other start-edge system columns because it is the only one carrying text: a
 * group row's label and count sit here, indented one step per nesting level, so the narrow
 * single-control width would truncate the second level of every grid.
 */
const GROUP_COLUMN_SIZE = 220

type SystemColumnSpec = {
	id: string
	type: SystemColumnType
	/** Width used when the def names none. */
	defaultWidth: number
	/** Edge used when the def names none. */
	defaultPinning: ColumnPinSide
	def: SystemColumnDef<TableFeatures> | undefined
}

/**
 * Turns one system column's spec plus its (optional) user def into a TanStack column.
 *
 * The def's fields go through the very same normalizers a user column's do, so
 * `pinning: 'start'`, `width: 60` and `align: 'center'` mean here exactly what they mean
 * anywhere else. `header` reaches the React layer on `meta.systemHeader` rather than
 * TanStack's `header`, because the header cells for these columns are rendered by the grid
 * (the select-all checkbox lives there) and have to be able to fall back to the built-in.
 */
function buildSystemColumn<TRow extends object>({
	id,
	type,
	defaultWidth,
	defaultPinning,
	def,
}: SystemColumnSpec): MappedColumnDef<TRow> {
	const widthDef = normalizeColumnWidth(def?.width) ?? { default: defaultWidth }
	const pinning = def?.pinning === undefined ? { side: defaultPinning } : normalizeColumnPinning(def.pinning)

	const meta: MappedColumnDef<TRow>['meta'] = {
		isSystemColumn: true,
		systemColumnType: type,
	}
	setIfDefined(meta, 'pinning', pinning)
	setIfDefined(meta, 'align', normalizeColumnAlign(def?.align))
	setIfDefined(meta, 'headerClassName', def?.headerClassName)
	setIfDefined(meta, 'cellClassName', def?.cellClassName)
	setIfDefined(meta, 'systemHeader', def?.header)

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const column: Record<string, any> = {
		id,
		header: () => null,
		cell: () => null,
		size: widthDef.default ?? defaultWidth,
		enableSorting: false,
		enableColumnFilter: false,
		// A system column's width is the one its `SystemColumnDef` states, and it offers no
		// `resizing` option of its own. Without this a grid with `resizing` on drew a resize handle
		// on the grip, the checkbox, the expander and the actions column alike.
		enableResizing: false,
		meta,
	}
	setIfDefined(column, 'minSize', widthDef.min)
	setIfDefined(column, 'maxSize', widthDef.max)

	return column as MappedColumnDef<TRow>
}

export function buildColumnList<TRow extends object>(
	userColumns: MappedColumnDef<TRow>[],
	opts: SystemColumnsOptions,
): MappedColumnDef<TRow>[] {
	const result: MappedColumnDef<TRow>[] = []

	if (opts.rowDrag) {
		result.push(
			buildSystemColumn({
				id: DRAG_COLUMN_ID,
				type: SystemColumnType.Drag,
				defaultWidth: NARROW_SYSTEM_COLUMN_SIZE,
				// First, ahead of the checkbox: the grip is what the row is held by, so it sits at the
				// row's leading edge, where both commercial grids put it. Pinned so a horizontally
				// scrolled grid keeps it in reach, and a system column so its track is fixed rather
				// than one more `1fr` share of the free width.
				defaultPinning: ColumnPinSide.Start,
				def: opts.rowDragColumn,
			}),
		)
	}

	if (opts.selection) {
		result.push(
			buildSystemColumn({
				id: SELECTION_COLUMN_ID,
				type: SystemColumnType.Selection,
				defaultWidth: NARROW_SYSTEM_COLUMN_SIZE,
				defaultPinning: ColumnPinSide.Start,
				def: opts.selectionColumn,
			}),
		)
	}

	if (opts.expanding) {
		result.push(
			buildSystemColumn({
				id: EXPAND_COLUMN_ID,
				type: SystemColumnType.Expand,
				defaultWidth: NARROW_SYSTEM_COLUMN_SIZE,
				// Pinned at the start edge, like the selection column it sits beside. It was the
				// one system column pinned nowhere, so a horizontally scrolled grid kept the
				// checkbox in view and let the chevron of the same row slide out of it.
				defaultPinning: ColumnPinSide.Start,
				def: opts.expandingColumn,
			}),
		)
	}

	if (opts.grouping) {
		result.push(
			buildSystemColumn({
				id: GROUP_COLUMN_ID,
				type: SystemColumnType.Group,
				defaultWidth: GROUP_COLUMN_SIZE,
				// After `__expand__` and before the user's columns, which is where both commercial
				// grids put theirs: the label is what a reader scans down, so it wants to be the
				// first thing with text in it. Pinned at the start edge like its two neighbours, so
				// a horizontally scrolled grid keeps the label beside the rows it names.
				defaultPinning: ColumnPinSide.Start,
				def: opts.groupingColumn,
			}),
		)
	}

	result.push(...userColumns)

	const needsActions =
		opts.editing || opts.deleting || opts.pinning || opts.ordering || opts.creating || opts.customRowActions
	if (needsActions) {
		result.push(
			buildSystemColumn({
				id: ACTIONS_COLUMN_ID,
				type: SystemColumnType.Actions,
				defaultWidth: getActionsColumnSize({
					editing: opts.editing,
					deleting: opts.deleting,
					pinning: opts.pinning,
					ordering: opts.ordering,
					creating: opts.creating,
					custom: opts.customRowActions,
					placement: opts.rowActionsPlacement ?? RowActionsPlacement.Inline,
				}),
				defaultPinning: ColumnPinSide.End,
				def: opts.rowActionsColumn,
			}),
		)
	}

	return result
}

/**
 * Extracts initial column pinning state from column defs.
 * Called before passing columns to TanStack so that
 * columns with `meta.pinning.side` or `meta.pinning.initialSide`
 * are registered in initial state.
 */
export function extractPinningState<TRow extends object>(
	columns: MappedColumnDef<TRow>[],
): { start: string[]; end: string[] } {
	const start: string[] = []
	const end: string[] = []

	visitMappedColumns(columns, (col) => {
		const pinDef = col.meta?.pinning
		if (!pinDef) return
		const position = pinDef.side ?? pinDef.initialSide
		const colId = mappedColumnId(col)
		if (!position || !colId) return
		if (position === ColumnPinSide.Start) start.push(colId)
		else end.push(colId)
	})

	return { start, end }
}
