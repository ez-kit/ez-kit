import { useGridComponents } from '../components-context'

import { useAriaHeaderRowIndexAttrs } from './aria-row-index'
import { HeaderLayoutProvider, useWindowedHeaders } from './column-window-context'
import { DataGridHeaderCell } from './header-cell'
import { useRowNavigationProps } from './keyboard-navigation'
import { useRenderCallbackState } from './table-context'

import type { ErasedRow, GridFeatures } from '../types'
import type { Header, HeaderGroup } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * What a `<DataGrid.HeaderRow>` render function receives.
 *
 * `TRow` defaults to `any` so nothing has to name it. Write it once at the call site —
 * `<DataGrid.HeaderRow<Order>>` — and the render arguments are typed. See
 * {@link DataGridBodyRenderArgs} for why it is explicit rather than inferred.
 */
export type DataGridHeaderRowRenderArgs<TRow extends object = ErasedRow> = {
	headerGroup: HeaderGroup<GridFeatures, TRow>
	header: Header<GridFeatures, TRow>
}

export type DataGridHeaderRowProps<TRow extends object = ErasedRow> = {
	headerGroup: HeaderGroup<GridFeatures, TRow>
	/** Render each header in this header row. Omit for the built-in cells. */
	children?: (args: DataGridHeaderRowRenderArgs<TRow>) => ReactNode
}

/** One `<tr>` of the table header. */

export function DataGridHeaderRow<TRow extends object = ErasedRow>({
	headerGroup,
	children,
}: DataGridHeaderRowProps<TRow>) {
	const { Tr } = useGridComponents().core
	useRenderCallbackState(typeof children === 'function')
	const headers = useWindowedHeaders(headerGroup.headers)
	const navigationProps = useRowNavigationProps()
	// `depth` is the group's 0-based position from the top of the header, which is exactly the
	// order ARIA counts the rows in — no need to ask the table for the list and index into it.
	const ariaRowIndexAttrs = useAriaHeaderRowIndexAttrs(headerGroup.depth)

	return (
		<Tr
			data-slot='tr'
			data-header-row-index={headerGroup.depth}
			{...navigationProps}
			{...ariaRowIndexAttrs}
		>
			{headers.map(({ header, layout }) => (
				<HeaderLayoutProvider
					key={layout?.key ?? header.id}
					value={layout}
				>
					{children ? children({ headerGroup, header }) : <DataGridHeaderCell header={header} />}
				</HeaderLayoutProvider>
			))}
		</Tr>
	)
}
