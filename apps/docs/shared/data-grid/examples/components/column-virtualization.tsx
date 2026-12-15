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
	{ region: 'North', revenue: [82, 86, 91, 94, 98, 102, 110, 108, 116, 121, 127, 139] },
	{ region: 'South', revenue: [64, 69, 71, 74, 80, 84, 89, 92, 95, 98, 103, 112] },
	{ region: 'West', revenue: [98, 101, 105, 110, 114, 118, 125, 129, 128, 135, 142, 156] },
]

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const columns = createColumns<(typeof data)[number]>([
	{ accessorKey: 'region', header: 'Region', width: 140, pinning: 'start' },
	...months.map((month, index) => ({
		id: month,
		header: month,
		width: 120,
		accessorFn: (row: (typeof data)[number]) => row.revenue[index],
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
