'use client'

import {
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	createPaginatedRowModel,
	createSortedRowModel,
	deletingFeature,
	rowPaginationFeature,
	rowSelectionFeature,
	rowSortingFeature,
	sortFns,
	tableFeatures,
} from '@ez-kit/data-grid-core/features'
import { useState } from 'react'

import { DataGrid } from 'shared/DataGrid'

import { columns, INITIAL_DATA } from './_data'

const features = tableFeatures({
	// Structural: the grid shell reads column widths, visibility and pin groups to lay out
	// the column grid. Everything below is this example's own.
	columnVisibilityFeature,
	columnPinningFeature,
	columnSizingFeature,
	rowSortingFeature,
	deletingFeature,
	rowPaginationFeature,
	rowSelectionFeature,
	sortFns,
	paginatedRowModel: createPaginatedRowModel(),
	sortedRowModel: createSortedRowModel(),
})

export function SelectionBarExample() {
	const [data, setData] = useState(INITIAL_DATA)
	const [log, setLog] = useState<string[]>([])

	const addLog = (msg: string) => {
		setLog((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev].slice(0, 5))
	}

	// One action, two places: the row's overflow menu and the action bar take the same entry
	// shape, so it is written once here and each kit draws it with its own chrome.
	const exportAction = (names: string[]) => ({
		id: 'export',
		label: 'Export',
		onAction: () => {
			addLog(`Export triggered: ${names.join(', ')}`)
		},
	})

	return (
		<div>
			<DataGrid
				features={features}
				data={data}
				columns={columns}
				sorting
				pagination={{ pageSize: 10 }}
				deleting={{
					onDelete: ({ row }) => {
						setData((prev) => prev.filter((r) => r !== row.original))
						addLog(`Deleted: ${row.original.name}`)
					},
					bulk: {
						onDelete: ({ rowIds }) => {
							const ids = new Set(rowIds)
							const names = data
								.filter((row) => ids.has(String(row.id)))
								.map((row) => row.name)
								.join(', ')
							setData((prev) => prev.filter((row) => !ids.has(String(row.id))))
							addLog(`Deleted: ${names}`)
						},
					},
				}}
				rowActions={{
					actions: ({ row }) => [exportAction([row.original.name])],
				}}
				selection={{
					bar: {
						onClear: () => {
							addLog('Selection cleared')
						},
						// Data, not markup: the kit draws the button, so it matches the Delete beside it.
						// The same entry shape `rowActions.actions` takes — see `exportAction` above.
						actions: ({ selectedRows }) => [exportAction(selectedRows.map((row) => row.original.name))],
					},
				}}
			/>

			{log.length > 0 && (
				<div
					style={{
						marginTop: '1.5rem',
						padding: '0.75rem 1rem',
						background: '#f8fafc',
						border: '1px solid #e2e8f0',
						borderRadius: 8,
						fontSize: 13,
						color: '#475569',
					}}
				>
					<div style={{ fontWeight: 600, marginBottom: '0.5rem', color: '#0f172a' }}>Action log</div>
					{log.map((entry, i) => (
						<div key={i}>{entry}</div>
					))}
				</div>
			)}
		</div>
	)
}
