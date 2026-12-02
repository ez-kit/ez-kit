'use client'

import {
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	createSortedRowModel,
	rowSortingFeature,
	sortFns,
	tableFeatures,
} from '@ez-kit/data-grid-core/features'
import { createColumns } from '@ez-kit/data-grid-react'
import { TableDevtoolsPanel, useTanStackTableDevtools } from '@tanstack/react-table-devtools/production'

import { DataGrid, useDataGrid } from 'shared/DataGrid'

const features = tableFeatures({
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	rowSortingFeature,
	sortFns,
	sortedRowModel: createSortedRowModel(),
})

const orders = [
	{ id: 'ORD-101', customer: 'Nina Chen', total: 140 },
	{ id: 'ORD-102', customer: 'Sam Rivera', total: 85 },
	{ id: 'ORD-103', customer: 'Ada Karim', total: 210 },
]

const columns = createColumns<(typeof orders)[number]>([
	{ accessorKey: 'id', header: 'Order' },
	{ accessorKey: 'customer', header: 'Customer' },
	{ accessorKey: 'total', header: 'Total ($)', align: 'end' },
])

export function DataGridDevtoolsExample() {
	const table = useDataGrid({
		features,
		data: orders,
		columns,
		sorting: true,
		debug: { debugRows: true },
		devtoolsKey: 'orders-grid',
	})
	useTanStackTableDevtools(table)

	return (
		<div className='space-y-4'>
			<DataGrid table={table} />
			<section
				aria-label='TanStack Table Devtools'
				className='h-[26rem] overflow-hidden rounded-md border'
			>
				<TableDevtoolsPanel />
			</section>
		</div>
	)
}
