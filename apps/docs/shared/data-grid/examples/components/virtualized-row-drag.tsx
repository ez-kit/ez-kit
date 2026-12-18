'use client'

import {
	columnOrderingFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	rowOrderingFeature,
	tableFeatures,
} from '@ez-kit/data-grid-core/features'
import { createColumns } from '@ez-kit/data-grid-react'
import { useMemo, useState } from 'react'

import { DataGridDnd } from 'shared/DataGridDnd'

const features = tableFeatures({
	columnVisibilityFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnOrderingFeature,
	rowOrderingFeature,
})

const VIRTUAL_ROW_COUNT = 10_000

type Task = { id: number; name: string; owner: string }

const columns = createColumns<Task>([
	{ accessorKey: 'id', header: '#', width: 80 },
	{ accessorKey: 'name', header: 'Task' },
	{ accessorKey: 'owner', header: 'Owner' },
] as never)

const dynamicColumns = createColumns<Task>([
	{
		accessorKey: 'name',
		header: 'Task',
		width: 180,
		cell: {
			component: ({ value }: { value: unknown }) => {
				if (typeof value !== 'string') return null
				return value === 'Task 1' ? <span className='block min-h-24'>{value}</span> : value
			},
		},
	},
	...Array.from({ length: 20 }, (_, index) => ({
		id: `detail${String(index)}`,
		header: `Detail ${String(index + 1)}`,
		width: 110,
		accessorFn: (row: Task) => row.owner,
	})),
])

export function VirtualizedRowDragExample() {
	const [dynamic] = useState(
		() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('dynamic'),
	)
	const data = useMemo(
		() =>
			Array.from({ length: dynamic ? 200 : VIRTUAL_ROW_COUNT }, (_, i) => ({
				id: i + 1,
				name: `Task ${String(i + 1)}`,
				owner: `Owner ${String((i % 12) + 1)}`,
			})),
		[dynamic],
	)

	return (
		<div className='flex min-w-0 flex-col gap-2'>
			<DataGridDnd
				features={features}
				data={data}
				columns={dynamic ? dynamicColumns : columns}
				getRowId={(row: Task) => String(row.id)}
				layout={{ stickyHeader: true, maxHeight: '420px' }}
				virtualization={{
					row: { estimateSize: 49, overscan: dynamic ? 2 : 10, dynamic },
					column: dynamic ? { overscan: 0 } : false,
				}}
				ordering={{ row: true }}
			/>
		</div>
	)
}
