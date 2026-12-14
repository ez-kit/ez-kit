import { useMemo } from 'react'

import { useGridComponents } from '../components-context'

import { HeaderLayoutProvider, useWindowedHeaders } from './column-window-context'
import { DataGridFooterCell } from './footer-cell'
import { useRenderCallbackState } from './table-context'

import type { ErasedRow, GridFeatures } from '../types'
import type { Header, HeaderGroup } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * What a `<DataGrid.FooterRow>` render function receives.
 *
 * `TRow` defaults to `any` so nothing has to name it. Write it once at the call site —
 * `<DataGrid.FooterRow<Order>>` — and the render arguments are typed. See
 * {@link DataGridBodyRenderArgs} for why it is explicit rather than inferred.
 */
export type DataGridFooterRowRenderArgs<TRow extends object = ErasedRow> = {
	footerGroup: HeaderGroup<GridFeatures, TRow>
	header: Header<GridFeatures, TRow>
}

export type DataGridFooterRowProps<TRow extends object = ErasedRow> = {
	/**
	 * The footer group this row renders, from `table.getFooterGroups()`.
	 *
	 * Named `footerGroup` for the thing it is, the way `<DataGrid.HeaderRow>` takes a
	 * `headerGroup` — TanStack builds both from the same `HeaderGroup` shape.
	 */
	footerGroup: HeaderGroup<GridFeatures, TRow>
	/** Render each header in this footer row. Omit for the built-in cells. */
	children?: (args: DataGridFooterRowRenderArgs<TRow>) => ReactNode
}

/** One `<tr>` of the table footer. */

export function DataGridFooterRow<TRow extends object = ErasedRow>({
	footerGroup,
	children,
}: DataGridFooterRowProps<TRow>) {
	const { Tr } = useGridComponents().core
	useRenderCallbackState(typeof children === 'function')
	const headers = useWindowedHeaders(footerGroup.headers)
	const spanned = useMemo(() => footerGroup.headers.some((header) => header.colSpan > 1), [footerGroup.headers])

	return (
		<Tr
			data-slot='tr'
			data-spanned-footer={spanned ? 'true' : undefined}
		>
			{headers.map(({ header, layout }) => (
				<HeaderLayoutProvider
					key={layout?.key ?? header.id}
					value={layout}
				>
					{children ? children({ footerGroup, header }) : <DataGridFooterCell header={header} />}
				</HeaderLayoutProvider>
			))}
		</Tr>
	)
}
