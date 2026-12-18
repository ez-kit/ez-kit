'use client'

import {
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	tableFeatures,
} from '@ez-kit/data-grid-core/features'
import { createColumns } from '@ez-kit/data-grid-react'

import { DataGrid } from 'shared/DataGrid'

const features = tableFeatures({
	columnVisibilityFeature,
	columnPinningFeature,
	columnSizingFeature,
})

const data = [
	{ region: 'North', baseRevenue: 82 },
	{ region: 'South', baseRevenue: 64 },
	{ region: 'West', baseRevenue: 98 },
]

type RevenueRow = (typeof data)[number]

const columns = createColumns<RevenueRow>([
	{ accessorKey: 'region', header: 'Region', width: 140, pinning: 'start' },
	...Array.from({ length: 999 }, (_, index) => ({
		id: `day-${String(index + 1)}`,
		header: `Day ${String(index + 1)}`,
		width: 120,
		accessorFn: (row: RevenueRow) => row.baseRevenue + ((index * 7) % 40),
	})),
])

export function ColumnVirtualizationExample() {
	return (
		<DataGrid
			features={features}
			data={data}
			columns={columns}
			virtualization={{ column: true }}
		/>
	)
}
