import { Fragment } from 'react'

import { useGridComponents } from '../components-context'

import { DataGridHeaderRow } from './header-row'
import { useRenderCallbackState, useDataGridTable, useDataGridState } from './table-context'
import { useRowSectionRef } from './virtual-context'

import type { ErasedRow, DataTable, GridFeatures } from '../types'
import type { HeaderGroup } from '@tanstack/table-core'
import type { ReactNode } from 'react'

export type DataGridHeaderProps<TRow extends object = ErasedRow> = {
	/**
	 * Adds `data-sticky="true"` to the thead for structural CSS targeting.
	 *
	 * Omit it — the default — and the flag is read from the grid's own `layout.stickyHeader`
	 * option. The prop exists only to force the value; without that fallback a
	 * `<DataGrid.Header />` placed inside a custom `<DataGrid.Table>` body would
	 * silently lose sticky positioning.
	 *
	 * Named `sticky`, not `stickyHeader`: the component already says "header", the way the
	 * neighbouring local overrides drop the prefix too (`<DataGrid.ActiveFiltersBar position>`,
	 * `<DataGrid.GlobalFilterInput placeholder>`).
	 */
	sticky?: boolean
	/** Render each header group. Omit for the built-in header rows. */
	children?: (args: DataGridHeaderRenderArgs<TRow>) => ReactNode
}

/**
 * What a `<DataGrid.Header>` render function receives.
 *
 * `TRow` defaults to `any` so nothing has to name it. Write it once at the call site —
 * `<DataGrid.Header<Order>>` — and the render arguments are typed. See
 * {@link DataGridBodyRenderArgs} for why it is explicit rather than inferred.
 */
export type DataGridHeaderRenderArgs<TRow extends object = ErasedRow> = {
	table: DataTable<GridFeatures, TRow>
	headerGroup: HeaderGroup<GridFeatures, TRow>
}

/**
 * Renders the table `<thead>` with all header groups.
 *
 * Emits data attributes consumed by the structural stylesheet
 * (`@ez-kit/data-grid-react/styles.css`):
 * - `data-slot="thead" | "tr" | "th" | "header-main" | "sort-trigger" | "header-extras"`
 * - `data-sticky="true"` on the thead when sticky header is on
 * - `data-sortable="true"` and `data-sort-direction="asc | desc | none"` on sortable headers
 * - `data-draft-sorting="<index>"` on a `<th>` whose sort is pending under `draft`
 *   (the column's position in the not-yet-applied sort array)
 *
 * Pin offsets are written as CSS variables via {@link getCommonPinStyles}; the
 * structural CSS reads them on `[data-pinned]` elements.
 */

export function Header<TRow extends object = ErasedRow>({ sticky, children }: DataGridHeaderProps<TRow> = {}) {
	const table = useDataGridTable<TRow>()
	const isSticky = sticky ?? table.grid.layout.stickyHeader
	const ref = useRowSectionRef<HTMLTableSectionElement>('header', isSticky)

	// A render callback may inspect mutable table answers inline. Keep its existing live
	// behaviour while the default structure observes only its memoized group model.
	useRenderCallbackState(typeof children === 'function')
	const headerGroups = useDataGridState(() => table.getHeaderGroups())

	const { Thead } = useGridComponents().core

	return (
		<Thead
			ref={ref}
			data-slot='thead'
			{...(isSticky ? { 'data-sticky': 'true' } : {})}
		>
			{headerGroups.map((headerGroup) => (
				<Fragment key={headerGroup.id}>
					{children ? children({ table, headerGroup }) : <DataGridHeaderRow headerGroup={headerGroup} />}
				</Fragment>
			))}
		</Thead>
	)
}
