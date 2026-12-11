import { rowItemOf } from '../items-source/resolve-item'
import { filtersRows } from '../utils/filters-rows'

import type { ItemsLists, ListItem } from '../items-source'
import type { DataTable, GridFeatures } from '../types'
import type { ColumnCellMeta, ColumnFilteringMeta, FormColumnMeta } from '@ez-kit/data-grid-core'
import type { Column } from '@tanstack/table-core'

/**
 * The source kind of a column filter.
 */
export const FilterSourceKind = {
	/** A filterable column of the grid. */
	Column: 'column',
} as const

export type FilterSourceKind = (typeof FilterSourceKind)[keyof typeof FilterSourceKind]

/** The column that owns the filter. */
export type FilterSource = { kind: typeof FilterSourceKind.Column; column: Column<GridFeatures, object> }

/** The two pieces of a column's meta a filter reads. */
export type FilterTargetMeta = {
	cell?: ColumnCellMeta | undefined
	filtering?: ColumnFilteringMeta | undefined
}

/**
 * One column filter as read by the model, controls, chips and panel.
 *
 * Internal: a consumer sees `DataGridFilterTarget`, which writes through `filter.setValue` and
 * never through `setValue` here.
 */
export type FilterTarget = {
	/** The column id. */
	id: string
	/** The column's string header, falling back to its id. */
	label: string
	meta: FilterTargetMeta
	getValue: () => unknown
	setValue: (next: unknown) => void
	/** The column's faceted unique values. */
	facetedValues: () => Map<unknown, number> | undefined
	/**
	 * `value → cell.config.getItem(row)` over the column's faceted rows, for each value the first
	 * row that has it — what labels a faceted value with no list behind it. `undefined` when the
	 * column has no `getItem` or is not faceted.
	 */
	facetedIndex?: () => ReadonlyMap<string, ListItem> | undefined
	/**
	 * The target's value lists as a component already read them — the values on offer, and the one
	 * that labels them. Set by the component that subscribed; without it, the filter model reads a
	 * fixed list straight off the meta and a hook list as still loading.
	 */
	lists?: ItemsLists
	source: FilterSource
}

/**
 * The column's resolved `filtering` meta, or `undefined` when it has none or turned it off.
 *
 * `ColumnMeta` is declared `in out` upstream, so no concrete instantiation is assignable to any
 * other and the cast is forced by the variance annotation rather than chosen.
 */
export function filteringMetaOf<TRow extends object>(column: Column<GridFeatures, TRow>) {
	const meta = column.columnDef.meta as FormColumnMeta | undefined
	return { meta, filteringMeta: meta?.filtering === false ? undefined : meta?.filtering }
}

/** The column's string header, falling back to its id. */
export function columnLabel<TRow extends object>(column: Column<GridFeatures, TRow>): string {
	const header = column.columnDef.header
	return typeof header === 'string' ? header : column.id
}

type FacetedRows = readonly { original: unknown; getValue: (columnId: string) => unknown }[]

type CachedIndex = { getItem: (row: unknown) => ListItem | undefined; index: Map<string, ListItem> }

/**
 * Per rows array, then per column. Not the array alone: with no filter applied TanStack hands every
 * column the same pre-filtered rows, so an array-keyed cache would give the second column the
 * first one's labels.
 */
const facetedIndexes = new WeakMap<FacetedRows, Map<string, CachedIndex>>()

/**
 * The index behind {@link FilterTarget.facetedIndex}, rebuilt with the faceted row model or a new
 * `getItem` and only then: it is a function of those, so there is nothing else to invalidate.
 */
function facetedIndexOf(
	rows: FacetedRows,
	columnId: string,
	getItem: (row: unknown) => ListItem | undefined,
): Map<string, ListItem> {
	let byColumn = facetedIndexes.get(rows)
	if (!byColumn) {
		byColumn = new Map()
		facetedIndexes.set(rows, byColumn)
	}
	const known = byColumn.get(columnId)
	if (known?.getItem === getItem) return known.index
	const index = new Map<string, ListItem>()
	for (const row of rows) {
		const raw = row.getValue(columnId)
		if (raw === undefined || raw === null || raw === '') continue
		const value = String(raw)
		if (index.has(value)) continue
		const item = rowItemOf(getItem, row.original)
		if (item) index.set(value, item)
	}
	byColumn.set(columnId, { getItem, index })
	return index
}

/** The filter target of a column, read and written through the column itself. */
export function columnFilterTarget<TRow extends object>(column: Column<GridFeatures, TRow>): FilterTarget {
	const { meta, filteringMeta } = filteringMetaOf(column)
	const getItem = meta?.cell?.getItem
	return {
		id: column.id,
		label: columnLabel(column),
		meta: { cell: meta?.cell, filtering: filteringMeta },
		getValue: () => column.getFilterValue(),
		setValue: (next) => {
			column.setFilterValue(next)
		},
		facetedValues: () => column.getFacetedUniqueValues() as Map<unknown, number> | undefined,
		...(getItem !== undefined && filteringMeta?.faceted === true
			? {
					facetedIndex: () => {
						// Optional-called: the faceted row model is `columnFacetingFeature`'s, which a feature
						// set may leave out — and then there is simply no index.
						// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature API; see the FEATURE GUARDS note in types.ts
						const rows = column.getFacetedRowModel?.().rows as FacetedRows | undefined
						return rows ? facetedIndexOf(rows, column.id, getItem) : undefined
					},
				}
			: {}),
		// Row-erased, like every other reader of the column outside the generic grid.
		source: { kind: FilterSourceKind.Column, column: column as unknown as Column<GridFeatures, object> },
	}
}

/** A column the filter surfaces offer: not a system column, not switched off, and filterable. */
function isFilterableColumn<TRow extends object>(column: Column<GridFeatures, TRow>): boolean {
	const { meta } = filteringMetaOf(column)
	if (meta?.isSystemColumn) return false
	if (meta?.filtering === false) return false
	return column.getCanFilter()
}

/** The filterable columns in column order. */
export function collectFilterTargets<TRow extends object>(table: DataTable<GridFeatures, TRow>): FilterTarget[] {
	if (!filtersRows(table)) return []
	return table.getAllLeafColumns().filter(isFilterableColumn).map(columnFilterTarget)
}
