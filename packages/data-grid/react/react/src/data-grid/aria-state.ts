import { rowSetModel } from '@ez-kit/data-grid-core'

import { ColumnSortDirection } from '../types'

import type { DataTable, ErasedRow, GridFeatures } from '../types'

/**
 * The grid's state, as the accessibility tree reads it.
 *
 * Everything here is written by the **shared** layer rather than by a kit, for the reason
 * `aria-label` on the table is: a screen reader's account of a sort, a selection or a row total
 * is a property of the grid, not of how one kit draws it, and a rule that lived in each kit
 * would be a rule one kit could quietly not have. Both kits gained all of it at once.
 *
 * Precedence is deliberate where a kit does have an opinion. The heroui kit renders through
 * React Aria, whose components build their own prop bag and spread it **after** whatever they
 * were handed (this is the same mechanism as issue #223), so anything React Aria authors for
 * its collection wins over the value written here — which is the right way round, since it is
 * the one that knows what its collection currently holds.
 */

/** `aria-sort`, as ARIA spells the three states a sortable column can be in. */
export const AriaSort = {
	Ascending: 'ascending',
	Descending: 'descending',
	None: 'none',
} as const

export type AriaSort = (typeof AriaSort)[keyof typeof AriaSort]

const SORT_DIRECTION_TO_ARIA: Record<ColumnSortDirection, AriaSort> = {
	[ColumnSortDirection.Asc]: AriaSort.Ascending,
	[ColumnSortDirection.Desc]: AriaSort.Descending,
	[ColumnSortDirection.None]: AriaSort.None,
}

/**
 * `aria-sort` for one header cell, or nothing at all.
 *
 * A column that cannot be sorted gets no attribute rather than `'none'`: `'none'` means "sortable,
 * not currently sorted", so writing it on every column would announce a whole grid as sortable.
 */
export function ariaSortAttrs(canSort: boolean, direction: ColumnSortDirection): { 'aria-sort'?: AriaSort } {
	return canSort ? { 'aria-sort': SORT_DIRECTION_TO_ARIA[direction] } : {}
}

/**
 * `aria-expanded` for one row, or nothing at all.
 *
 * A row that cannot expand gets no attribute rather than `'false'`, for the same reason an
 * unsortable column gets no `aria-sort`: `false` means "expandable, currently closed", so writing
 * it on every row would announce a flat grid as a tree.
 *
 * The attribute belongs on the row rather than on the chevron. A reader arriving at the row is
 * told it can be opened before finding the control that opens it, and a kit that draws no chevron
 * at all still announces the state. The chevron keeps its own label — the two are not redundant,
 * because the button says what activating it *does* and the row says what it currently *is*.
 */
export function ariaExpandedAttrs(canExpand: boolean, isExpanded: boolean): { 'aria-expanded'?: boolean } {
	return canExpand ? { 'aria-expanded': isExpanded } : {}
}

export const { hasPartialRowSet, rowTotalOf, hasTrustedRowTotal, resolvePageStartIndex } = rowSetModel

/**
 * ARIA's own "the total is not known" sentinel, which is what an infinite grid honestly has
 * while it can load more: `hasNextPage` / `hasPreviousPage` say another page exists without
 * saying how many rows are behind it. Once neither holds, the grid has every row and writes no
 * count at all.
 */
export const UNKNOWN_ROW_COUNT = -1

/**
 * `aria-rowcount` — every row the query matches, plus the header rows, which ARIA counts.
 *
 * The row total is trustworthy exactly when the grid paginates client-side or the consumer
 * supplied one; a manual grid told neither `rowCount` nor `pageCount` has no idea, and
 * {@link UNKNOWN_ROW_COUNT} is the answer for it. This is the same test `pagination.tsx` makes
 * before it prints "of N".
 */
export function resolveAriaRowCount<TRow extends object = ErasedRow>(table: DataTable<GridFeatures, TRow>): number {
	const total = hasTrustedRowTotal(table) ? (rowTotalOf(table) ?? table.getRowModel().rows.length) : undefined
	if (total === undefined) return UNKNOWN_ROW_COUNT
	return table.getHeaderGroups().length + total
}
