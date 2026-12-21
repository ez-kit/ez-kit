import { Fragment } from 'react'

import { useGridComponents } from '../components-context'

import { DataGridFooterRow } from './footer-row'
import { useRenderCallbackState, useDataGridTable, useDataGridState } from './table-context'
import { useRowSectionRef } from './virtual-context'

import type { ErasedRow, DataTable, GridFeatures } from '../types'
import type { HeaderGroup } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * What a `<DataGrid.Footer>` render function receives.
 *
 * `TRow` defaults to `any` so nothing has to name it. Write it once at the call site —
 * `<DataGrid.Footer<Order>>` — and the render arguments are typed. See
 * {@link DataGridBodyRenderArgs} for why it is explicit rather than inferred.
 */
export type DataGridFooterRenderArgs<TRow extends object = ErasedRow> = {
	table: DataTable<GridFeatures, TRow>
	footerGroup: HeaderGroup<GridFeatures, TRow>
}

export type DataGridFooterProps<TRow extends object = ErasedRow> = {
	/**
	 * Stick the footer to the bottom of the scroll container for this footer only.
	 *
	 * Omit it — the default — and the flag is read from the grid's own `layout.stickyFooter`,
	 * so a hand-placed footer keeps whatever the grid asked for.
	 *
	 * Named `sticky`, not `stickyFooter`: the component already says "footer", the same way
	 * `<DataGrid.Header sticky>` does.
	 */
	sticky?: boolean
	/** Render each footer group. Omit for the built-in footer rows. */
	children?: (args: DataGridFooterRenderArgs<TRow>) => ReactNode
}

/**
 * Table `<tfoot>`, built from each column's `footer`.
 *
 * The default layout mounts it for you as soon as one column declares a `footer` — see
 * `layout.footer`. Place it by hand only inside a custom `<DataGrid.Table>` body, where
 * `children` replace the header/body pair and nothing is mounted for you.
 *
 * Emits `data-slot="tfoot"` and, when sticky, `data-sticky="true"` — the same attribute
 * `<DataGrid.Header>` sets, so a kit paints both from one rule.
 *
 * @example
 * ```tsx
 * <DataGrid.Table>
 *   <DataGrid.Header />
 *   <DataGrid.Body />
 *   <DataGrid.Footer />
 * </DataGrid.Table>
 * ```
 */

export function Footer<TRow extends object = ErasedRow>({ sticky, children }: DataGridFooterProps<TRow> = {}) {
	const table = useDataGridTable<TRow>()
	const isSticky = sticky ?? table.grid.layout.stickyFooter
	const footerRef = useRowSectionRef<HTMLTableSectionElement>('footer', isSticky)
	const { Tfoot } = useGridComponents().core

	// A render callback may inspect mutable table answers inline. Keep its existing live
	// behaviour while the default structure observes only its memoized group model.
	useRenderCallbackState(typeof children === 'function')
	const footerGroups = useDataGridState(() => table.getFooterGroups())

	const stickyAttr = isSticky ? { 'data-sticky': 'true' as const } : {}

	return (
		<Tfoot
			data-slot='tfoot'
			ref={footerRef}
			{...stickyAttr}
		>
			{footerGroups.map((footerGroup) => (
				<Fragment key={footerGroup.id}>
					{children ? children({ table, footerGroup }) : <DataGridFooterRow footerGroup={footerGroup} />}
				</Fragment>
			))}
		</Tfoot>
	)
}
