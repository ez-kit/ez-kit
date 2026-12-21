'use client'

import { createColumns, GridDirection } from '@ez-kit/data-grid-core'
import { allDataGridFeatures } from '@ez-kit/data-grid-core/features/all'
import { useState } from 'react'

import { DataGrid, useDataGrid } from 'shared/DataGrid'

import type { GridScrollAlignment } from '@ez-kit/data-grid-react'

type DemoRow = { id: string }

const data: DemoRow[] = Array.from({ length: 160 }, (_, index) => ({ id: `r${String(index)}` }))
const columns = createColumns<DemoRow>(
	Array.from({ length: 32 }, (_, index) => {
		const id = `c${String(index)}`
		return {
			id,
			header: id,
			accessorFn: (row: DemoRow) => `${row.id}/${id}`,
			width: 112,
			...(index === 0 ? { pinning: 'start' as const } : index === 31 ? { pinning: 'end' as const } : {}),
		}
	}),
)

export function VirtualizedNavigationExample() {
	const [rowId, setRowId] = useState('r100')
	const [columnId, setColumnId] = useState('c20')
	const [alignment, setAlignment] = useState<GridScrollAlignment>('center')
	const [rows, setRows] = useState(true)
	const [columnsEnabled, setColumnsEnabled] = useState(true)
	const [rtl, setRtl] = useState(false)
	const [smooth, setSmooth] = useState(false)
	const [stickyHeader] = useState(
		() => typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('nonsticky'),
	)
	const table = useDataGrid({
		data,
		columns,
		features: allDataGridFeatures,
		direction: rtl ? GridDirection.Rtl : GridDirection.Ltr,
		getRowId: (row) => row.id,
		layout: { stickyHeader, maxHeight: '360px' },
		virtualization: {
			row: rows ? { estimateSize: stickyHeader ? 56 : 24, overscan: 0 } : false,
			column: columnsEnabled ? { overscan: 0 } : false,
		},
		pinning: { column: true, row: { top: true, bottom: true } },
		initialState: {
			columnVisibility: { c9: false },
			rowPinning: { top: ['r0'], bottom: ['r159'] },
		},
	})
	const behavior = smooth ? 'smooth' : 'instant'

	return (
		<div
			dir={rtl ? 'rtl' : 'ltr'}
			className='mx-auto grid max-w-3xl grid-cols-1 gap-3 p-3'
		>
			<div className='flex flex-wrap items-center gap-3'>
				<label>
					Row{' '}
					<input
						aria-label='Target row'
						value={rowId}
						onChange={(event) => {
							setRowId(event.currentTarget.value)
						}}
					/>
				</label>
				<label>
					Column{' '}
					<input
						aria-label='Target column'
						value={columnId}
						onChange={(event) => {
							setColumnId(event.currentTarget.value)
						}}
					/>
				</label>
				<label>
					Alignment
					<select
						value={alignment}
						onChange={(event) => {
							setAlignment(event.currentTarget.value as GridScrollAlignment)
						}}
					>
						<option value='auto'>Auto</option>
						<option value='start'>Start</option>
						<option value='center'>Center</option>
						<option value='end'>End</option>
					</select>
				</label>
				<button
					type='button'
					onClick={() => {
						table.scroll.toCell(rowId, columnId, { align: { row: alignment, column: alignment }, behavior })
					}}
				>
					Reveal cell
				</button>
				<button
					type='button'
					onClick={() => {
						table.scroll.toRow(rowId, { align: alignment, behavior })
					}}
				>
					Reveal row
				</button>
				<button
					type='button'
					onClick={() => {
						table.scroll.toColumn(columnId, { align: alignment, behavior })
					}}
				>
					Reveal column
				</button>
			</div>
			<div className='flex flex-wrap gap-3'>
				<label>
					<input
						type='checkbox'
						checked={rows}
						onChange={(event) => {
							setRows(event.currentTarget.checked)
						}}
					/>{' '}
					Window rows
				</label>
				<label>
					<input
						type='checkbox'
						checked={columnsEnabled}
						onChange={(event) => {
							setColumnsEnabled(event.currentTarget.checked)
						}}
					/>{' '}
					Window columns
				</label>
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
				<label>
					<input
						type='checkbox'
						checked={smooth}
						onChange={(event) => {
							setSmooth(event.currentTarget.checked)
						}}
					/>{' '}
					Smooth scrolling
				</label>
			</div>
			<DataGrid table={table} />
		</div>
	)
}
