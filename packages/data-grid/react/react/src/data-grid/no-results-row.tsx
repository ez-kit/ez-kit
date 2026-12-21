import { useGridComponents } from '../components-context'

import { useFullColumnSpan } from './column-window-context'
import { flexRender } from './flex-render'
import { useDataGridState, useDataGridTable } from './table-context'

import type { ReactNode } from 'react'

/** What a `<DataGrid.NoResultsRow>` render function receives. */
export type DataGridNoResultsRowRenderArgs = {
	/** Visible leaf columns — the `colSpan` a full-width row needs. */
	columnCount: number
}

export type DataGridNoResultsRowProps = {
	/**
	 * Custom no-results content, rendered inside the kit's `<Tbody><Tr><Td colSpan>`
	 * scaffold — so the table markup stays valid and you supply only what goes in the cell.
	 *
	 * Takes precedence over `fallbacks.noResults.component`, which is the same override set
	 * once for the whole grid rather than at this one mount point.
	 *
	 * @example
	 * ```tsx
	 * <DataGrid.NoResultsRow>Nothing matches those filters.</DataGrid.NoResultsRow>
	 * ```
	 */
	children?: ReactNode | ((args: DataGridNoResultsRowRenderArgs) => ReactNode)
}

export function NoResultsRow({ children }: DataGridNoResultsRowProps = {}) {
	const table = useDataGridTable()
	const gridComponents = useGridComponents()
	const { Tbody, Tr, Td } = gridComponents.core
	const { NoResultsState } = gridComponents.fallbacks

	const columnCount = useDataGridState(() => table.getVisibleLeafColumns().length)
	const span = useFullColumnSpan(columnCount)
	const customContent = table.grid.fallbacks.noResults.component

	const content =
		children !== undefined ? (
			typeof children === 'function' ? (
				children({ columnCount })
			) : (
				children
			)
		) : customContent !== undefined ? (
			flexRender(customContent, { columnCount })
		) : (
			<NoResultsState columnCount={columnCount} />
		)

	return (
		<Tbody data-slot='tbody'>
			<Tr data-slot='tr'>
				<Td
					data-slot='no-results-cell'
					{...span}
				>
					<div data-slot='fallback-content'>{content}</div>
				</Td>
			</Tr>
		</Tbody>
	)
}
