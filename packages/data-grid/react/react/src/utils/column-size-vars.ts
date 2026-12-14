import { columnWindowing } from '@ez-kit/data-grid-core'

import { getVisualLeafColumns } from './visual-column-order'

import type { DataTable, GridFeatures } from '../types'
import type { ColumnSizingState } from '@tanstack/table-core'
import type { CSSProperties } from 'react'

const { getColumnTrackFloor } = columnWindowing
export const { isFixedTrack } = columnWindowing

/**
 * Builds a CSS custom property map for all column widths.
 * Set these on `<table style={vars}>` so that `<th>` / `<td>` can read
 * widths via `calc(var(--header-{id}-size) * 1px)` without per-cell re-renders.
 *
 * Also emits `--dg-table-min-width` — the summed width of the visible leaf columns,
 * i.e. the narrowest the row grid can ever be. The structural stylesheet floors the
 * table box at it, which is load-bearing for column pinning: the rows carry the column
 * grid but are laid out as *block* boxes, so without a floor the table box is only as
 * wide as the scrollport while its grid tracks overflow it. `position: sticky` is
 * clamped to its containing block — that too-narrow row — so past
 * `scrollWidth − rowWidth` the browser drags every left-pinned cell out of the
 * scrollport along with the content, leaving behind only the pin shadow (which sits on
 * the wrapper and is never clamped).
 */
export function getColumnSizeVars<TRow extends object>(table: DataTable<GridFeatures, TRow>): CSSProperties {
	const headers = table.getFlatHeaders()
	const vars: Record<string, string> = {}

	for (const header of headers) {
		const colId = header.column.id
		vars[`--header-${colId}-size`] = String(header.getSize())
		vars[`--col-${colId}-size`] = String(header.column.getSize())
	}

	const { columnSizing } = table.store.state
	const minWidth = table.getVisibleLeafColumns().reduce((acc, col) => acc + getColumnTrackFloor(col, columnSizing), 0)
	vars['--dg-table-min-width'] = `${String(minWidth)}px`

	return vars
}

/**
 * Whether a column states a `max` width. TanStack's default column def gives every column
 * `maxSize: Number.MAX_SAFE_INTEGER`, so a column without one still carries that sentinel.
 */
function hasMaxWidth(maxSize: number | undefined): maxSize is number {
	return maxSize !== undefined && maxSize < Number.MAX_SAFE_INTEGER
}

/**
 * Builds the `grid-template-columns` value from visible leaf columns.
 *
 * A fixed column (see {@link isFixedTrack}) gets its exact width. Every other column fills the
 * grid's free width from {@link getColumnTrackFloor} up: `minmax(floor, 1fr)`, or `minmax(floor, max)`
 * when it has a `max` — a `fr` track cannot be capped, and a bounded track grows to its limit
 * before the `fr` tracks share what is left. When every column is fixed nothing fills, and the
 * row's background carries on past the last track.
 *
 * The tracks follow {@link getVisualLeafColumns} — start, centre, end — because that
 * is the order the cells that occupy them are rendered in.
 */
export function getGridTemplateColumns<TRow extends object>(table: DataTable<GridFeatures, TRow>): string {
	const { columnSizing } = table.store.state
	return getVisualLeafColumns(table)
		.map((col) => {
			const size = `calc(var(--col-${col.id}-size) * 1px)`
			if (isFixedTrack(col, columnSizing)) return size
			// Without a `min`, the floor is the column's size — read through its variable like a fixed
			// track, so the two stay one value.
			const min = col.columnDef.meta?.width?.min
			const floor = min === undefined ? size : `${String(min)}px`
			const { maxSize } = col.columnDef
			return hasMaxWidth(maxSize) ? `minmax(${floor}, ${String(maxSize)}px)` : `minmax(${floor}, 1fr)`
		})
		.join(' ')
}

type ColumnLayoutCSS = {
	sizeVars: CSSProperties
	gridTemplateColumns: string
}

const layoutCache = new WeakMap<
	object,
	{
		headers: readonly unknown[]
		sizing: ColumnSizingState
		layout: ColumnLayoutCSS
	}
>()

/** Header identity changes with definitions, visibility, grouping, pinning and visual order. */
export function getColumnLayoutCSS<TRow extends object>(table: DataTable<GridFeatures, TRow>): ColumnLayoutCSS {
	const headers = table.getFlatHeaders()
	const sizing = table.store.state.columnSizing
	const cached = layoutCache.get(table)
	if (cached?.headers === headers && cached.sizing === sizing) return cached.layout

	const layout = { sizeVars: getColumnSizeVars(table), gridTemplateColumns: getGridTemplateColumns(table) }
	layoutCache.set(table, { headers, sizing, layout })
	return layout
}
