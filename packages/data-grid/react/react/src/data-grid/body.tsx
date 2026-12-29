import { useGridComponents } from '../components-context'
import { shallow } from '../utils/shallow-equal'

import { BatchCreatedRows, CreatingRow } from './creating-row'
import { EmptyStateRow } from './empty-state-row'
import { LoadMoreFooter } from './load-more-footer'
import { LoadingBody } from './loading-body'
import { NoResultsRow } from './no-results-row'
import { RefetchOverlayHost } from './refetch-overlay'
import { DataGridRow } from './row'
import { usePublishRenderedRows } from './row-drag-registry'
import { RowScope } from './row-scope'
import { useDataGridTable, useDataGridState, useRenderCallbackState } from './table-context'
import { usePinnedRowOffsets } from './use-pinned-row-offsets'
import { VirtualBody } from './virtual-body'
import { useRowWindowEnabled } from './virtual-context'

import type { RowRootProps } from './row-context'
import type { DataTable, ErasedRow, GridFeatures } from '../types'
import type { Row } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * The item a Body renderer receives. Use an explicit row type on Body when the callback reads
 * row.original, because Body reads its table from context rather than a prop.
 */
export type DataGridBodyRenderArgs<TRow extends object = ErasedRow> = {
	table: DataTable<GridFeatures, TRow>
	row: Row<GridFeatures, TRow>
}

export type DataGridBodyProps<TRow extends object = ErasedRow> = {
	/**
	 * Render an individual mounted row. The grid retains ownership of its window, fallbacks and
	 * feature rows. Use Row for the standard host or spread useDataGridRow().rowProps onto a
	 * compatible custom host returned by the callback.
	 */
	children?: (args: DataGridBodyRenderArgs<TRow>) => ReactNode
}

export function Body<TRow extends object = ErasedRow>({ children }: DataGridBodyProps<TRow> = {}) {
	const rowWindowEnabled = useRowWindowEnabled()
	const table = useDataGridTable<TRow>()
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice
	const isPending = useDataGridState((s) => s.loading?.isPending ?? false)
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice
	const isCreatingOpen = useDataGridState((s) => s.creating?.isOpen ?? false)
	const rowCount = useDataGridState(() => table.getRowModel().rows.length)

	// Clear a previous virtual window before the current body publishes its own window.
	usePublishRenderedRows(null)

	const creatingMode = table.options.creating?.mode ?? 'row'
	const showCreatingRow =
		table.options.creating !== undefined && (creatingMode === 'pin-row' || (creatingMode === 'row' && isCreatingOpen))
	const fallbacks = table.grid.fallbacks
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- optional batch feature
	const drafts = useDataGridState((s) => Boolean(table.options.batch && s.batch && Object.keys(s.batch.created).length))
	const creating = (
		<>
			{showCreatingRow && <CreatingRow />}
			{drafts && <BatchCreatedRows />}
		</>
	)

	const { Tbody } = useGridComponents().core
	const previewBand = drafts ? <Tbody data-slot='tbody'>{creating}</Tbody> : null
	if (isPending && fallbacks.loading.enabled)
		return (
			<>
				{previewBand}
				<LoadingBody />
			</>
		)
	if (!showCreatingRow && rowCount === 0) {
		const rawDataLength = table.options.data.length
		if (rawDataLength === 0 && fallbacks.empty.enabled)
			return (
				<>
					{previewBand}
					<EmptyStateRow />
				</>
			)
		if (rawDataLength > 0 && fallbacks.noResults.enabled)
			return (
				<>
					{previewBand}
					<NoResultsRow />
				</>
			)
	}
	return rowWindowEnabled ? (
		<>
			{previewBand}
			<VirtualBody<TRow>
				renderRow={children}
				creating={drafts ? null : creating}
			/>
		</>
	) : (
		<OrdinaryBody<TRow>
			renderRow={children}
			creating={creating}
		/>
	)
}

function OrdinaryBody<TRow extends object>({
	renderRow,
	creating,
}: {
	renderRow: DataGridBodyProps<TRow>['children']
	creating: ReactNode
}) {
	const table = useDataGridTable<TRow>()
	const { Tbody } = useGridComponents().core
	const hasPinning = Boolean(table.options.enableRowPinning)
	const topRows = useDataGridState(() => (hasPinning ? table.getTopRows() : []), { compare: shallow })
	const bottomRows = useDataGridState(() => (hasPinning ? table.getBottomRows() : []), { compare: shallow })
	// The row-order write can reach this selector before the React owner projects the next model.
	const [centerRows] = useDataGridState(
		(state) => [hasPinning ? table.getCenterRows() : table.getRowModel().rows, state.rowOrder] as const,
		{ compare: shallow },
	)
	const isRefetching = useDataGridState(
		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice
		(s) => !table.grid.virtualization?.column && (s.loading?.isFetching ?? false) && !(s.loading?.isPending ?? false),
	)
	useRenderCallbackState(renderRow !== undefined)
	const registerTopRow = usePinnedRowOffsets(
		'top',
		topRows.map((row) => row.id),
	)
	const registerBottomRow = usePinnedRowOffsets(
		'bottom',
		bottomRows.map((row) => row.id),
	)
	function render(row: Row<GridFeatures, TRow>, rowRootProps?: RowRootProps) {
		return (
			<RowScope
				key={row.id}
				row={row}
				rowRootProps={rowRootProps}
				showExpandedPanel
			>
				{renderRow ? renderRow({ table, row }) : <DataGridRow row={row} />}
			</RowScope>
		)
	}

	const dataRows = [
		...topRows.map((row, index) => render(row, { 'data-pinned': 'top', ref: registerTopRow(index) })),
		...centerRows.map((row) => render(row)),
		...bottomRows.map((row, index) => render(row, { 'data-pinned': 'bottom', ref: registerBottomRow(index) })),
	]

	return (
		<Tbody data-slot='tbody'>
			{creating}
			{dataRows}
			<LoadMoreFooter />
			{isRefetching && topRows.length + centerRows.length + bottomRows.length > 0 && <RefetchOverlayHost />}
		</Tbody>
	)
}
