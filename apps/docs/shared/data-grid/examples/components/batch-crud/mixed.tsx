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

/** Stage creates and edits while single and bulk deletes update data immediately. */
export function BatchCrudMixedExample() {
	const [data, setData] = useState(() => makeUsers(12))

	return (
		<DataGrid
			features={features}
			data={data}
			columns={columns}
			getRowId={(user) => String(user.id)}
			selection
			pagination={{ pageSize: 6, items: [6, 12] }}
			editing={{ mode: 'row', batch: true }}
			creating={{ mode: 'modal', batch: true }}
			deleting={{
				onDelete: ({ row }) => {
					setData((current) => current.filter((user) => user.id !== row.original.id))
				},
				bulk: {
					confirmation: true,
					onDelete: ({ rowIds }) => {
						setData((current) => current.filter((user) => !rowIds.includes(String(user.id))))
					},
				},
			}}
			batch={{
				onApply: ({ created, updated }) => {
					setData((current) => {
						const changed = new Map(updated.map(({ rowId, values }) => [rowId, values]))
						const next = current.map((user) => ({ ...user, ...changed.get(String(user.id)) }))
						let id = Math.max(0, ...next.map((user) => user.id)) + 1
						for (const entry of created) {
							next.push({
								id: id++,
								name: entry.values.name ?? 'New user',
								email: entry.values.email ?? '',
								age: entry.values.age ?? 18,
								active: entry.values.active ?? true,
							})
						}
						return next
					})
				},
			}}
		>
			<DataGrid.Toolbar end={<DataGrid.CreateTrigger />} />
			<DataGrid.Table />
			<DataGrid.Pagination />
			<DataGrid.ActionBar />
		</DataGrid>
	)
}
