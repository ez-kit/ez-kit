'use client'

import { allDataGridFeatures } from '@ez-kit/data-grid-core/features/all'
import { createColumns } from '@ez-kit/data-grid-react'
import { useState } from 'react'

import { ColumnDragHandle } from 'shared/data-grid-dnd/handle'
import { DataGrid } from 'shared/DataGrid'
import { DataGridDnd } from 'shared/DataGridDnd'

import type { ColumnOrderState } from '@tanstack/table-core'

type DemoRow = { id: string }

const data: DemoRow[] = Array.from({ length: 10 }, (_, index) => ({ id: `r${String(index)}` }))
const columns = createColumns<DemoRow>(
	Array.from({ length: 32 }, (_, index) => {
		const id = `c${String(index)}`
		return {
			id,
			header: id,
			accessorFn: (row: DemoRow) => `${row.id}/${id}`,
			footer: `Total ${id}`,
			width: index === 2 ? 90 : index === 3 ? 130 : 110,
			...(index === 0 ? { pinning: 'start' as const } : index === 31 ? { pinning: 'end' as const } : {}),
		}
	}),
)

export function VirtualizedColumnDragExample() {
	const [rtl, setRtl] = useState(false)
	const [order, setOrder] = useState<ColumnOrderState>([])
	return (
		<div
			dir={rtl ? 'rtl' : 'ltr'}
			className='mx-auto grid max-w-3xl grid-cols-1 gap-3 p-3'
		>
			<label>
				<input
					type='checkbox'
					checked={rtl}
					onChange={(event) => {
						setRtl(event.currentTarget.checked)
					}}
				/>{' '}
				Right to left
			</label>
			<output aria-label='Committed column order'>{order.join(' ')}</output>
			<DataGridDnd
				features={allDataGridFeatures}
				direction={rtl ? 'rtl' : 'ltr'}
				data={data}
				columns={columns}
				getRowId={(row: DemoRow) => row.id}
				pinning={{ column: true }}
				ordering={{ column: { onChange: setOrder } }}
				virtualization={{ column: { overscan: 0 } }}
			>
				<DataGrid.Table>
					<DataGrid.Header>
						{({ headerGroup }) => (
							<DataGrid.HeaderRow headerGroup={headerGroup}>
								{({ header }) => (
									<DataGrid.HeaderCell header={header}>
										{({ label }) => (
											<DataGrid.HeaderMain>
												<ColumnDragHandle />
												{label}
											</DataGrid.HeaderMain>
										)}
									</DataGrid.HeaderCell>
								)}
							</DataGrid.HeaderRow>
						)}
					</DataGrid.Header>
					<DataGrid.Body />
					<DataGrid.Footer />
				</DataGrid.Table>
			</DataGridDnd>
		</div>
	)
}
