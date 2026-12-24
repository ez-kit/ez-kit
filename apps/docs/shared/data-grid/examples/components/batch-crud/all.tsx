'use client'

import {
	batchFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	createPaginatedRowModel,
	creatingFeature,
	deletingFeature,
	editingFeature,
	rowPaginationFeature,
	rowSelectionFeature,
	tableFeatures,
} from '@ez-kit/data-grid-core/features'
import { useState } from 'react'

import { DataGrid } from 'shared/DataGrid'

import { columns, makeUsers } from '../_data'

const features = tableFeatures({
	batchFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	paginatedRowModel: createPaginatedRowModel(),
	creatingFeature,
	deletingFeature,
	editingFeature,
	rowPaginationFeature,
	rowSelectionFeature,
})

/** Commit all three kinds of change in one update to the application's data. */
export function BatchCrudAllExample() {
	const [data, setData] = useState(() => makeUsers(6))
	const [summary, setSummary] = useState('No changes applied yet.')
	return (
		<>
			<p role='status'>{summary}</p>
			<DataGrid
				features={features}
				data={data}
				columns={columns}
				getRowId={(user) => String(user.id)}
				selection
				pagination={{ pageSize: 6, items: [6, 12] }}
				creating={{ mode: 'modal', batch: true }}
				editing={{ mode: 'row', batch: true }}
				deleting={{ batch: true, bulk: true }}
				batch={{
					onApply: ({ created, updated, deleted }) => {
						const removed = new Set(deleted.map((entry) => entry.rowId))
						const changes = new Map(updated.map((entry) => [entry.rowId, entry.values]))
						setData((current) => {
							const kept = current
								.filter((user) => !removed.has(String(user.id)))
								.map((user) => ({ ...user, ...changes.get(String(user.id)) }))
							const nextId = Math.max(0, ...current.map((user) => user.id)) + 1
							return [
								...created.map(({ values }, i) => ({
									id: nextId + i,
									name: values.name ?? 'New user',
									email: values.email ?? '',
									age: values.age ?? 18,
									active: values.active ?? true,
								})),
								...kept,
							]
						})
						setSummary(
							`Last Apply · ${String(created.length)} created · ${String(updated.length)} updated · ${String(deleted.length)} deleted`,
						)
					},
				}}
			>
				<DataGrid.Toolbar end={<DataGrid.CreateTrigger />} />
				<DataGrid.Table />
				<DataGrid.Pagination />
				<DataGrid.ActionBar />
			</DataGrid>
		</>
	)
}
