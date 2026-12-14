'use client'

import { createColumns, useDataGridRow, useDataGridTable, useGridComponents } from '@ez-kit/data-grid-react'
import { useState } from 'react'

import { DataGrid } from 'shared/DataGrid'

type Row = { id: string; index: number }

const rows: Row[] = Array.from({ length: 250 }, (_, index) => ({ id: `r${String(index)}`, index }))

const columns = createColumns<Row>(
	Array.from({ length: 36 }, (_, index) => {
		const id = `c${String(index)}`
		return { id, header: `Column ${String(index + 1)}`, width: 120, accessorFn: (row: Row) => `${row.id}:${id}` }
	}),
)

const dynamicColumns = createColumns<Row>(
	columns.map((column, index) =>
		index === 12
			? {
					...column,
					cell: {
						component: ({ row, value }) =>
							row.index % 8 === 0 ? <div style={{ minHeight: 96 }}>{String(value)} Tall content</div> : String(value),
					},
				}
			: column,
	),
)

export function VirtualizedDynamicRowsExample() {
	return (
		<DataGrid
			data={rows}
			columns={dynamicColumns}
			layout={{ stickyHeader: true, maxHeight: '360px' }}
			virtualization={{ row: { estimateSize: 44, dynamic: true }, column: true }}
		/>
	)
}

function CustomRow() {
	const [clicks, setClicks] = useState(0)
	const { Tr } = useGridComponents().core
	const { row, rowProps } = useDataGridRow<Row>({
		ref: markAttachedRow,
		onClick: () => {
			setClicks((count) => count + 1)
		},
	})

	return (
		<Tr
			{...rowProps}
			data-custom-root={row.id}
			data-row-clicks={clicks}
		>
			<DataGrid.RowCells<Row>>
				{({ cell }) => (
					<DataGrid.Cell cell={cell}>
						{({ content }) => (cell.column.id === 'c0' ? <strong>{content}</strong> : content)}
					</DataGrid.Cell>
				)}
			</DataGrid.RowCells>
		</Tr>
	)
}

function markAttachedRow(element: HTMLTableRowElement | null) {
	if (element?.isConnected) element.dataset.rowRef = 'attached'
}

export function VirtualizedComposedExample() {
	return (
		<DataGrid
			data={rows}
			columns={columns}
			layout={{ stickyHeader: true, maxHeight: '360px' }}
			virtualization={{ row: true, column: true }}
		>
			<DataGrid.Table>
				<DataGrid.Header>{({ headerGroup }) => <DataGrid.HeaderRow headerGroup={headerGroup} />}</DataGrid.Header>
				<DataGrid.Body<Row>>
					{({ row }) => (row.original.index % 2 === 0 ? <CustomRow /> : <DataGrid.Row row={row} />)}
				</DataGrid.Body>
			</DataGrid.Table>
		</DataGrid>
	)
}

function ScrollControls() {
	const table = useDataGridTable()
	return (
		<div className='flex flex-wrap gap-3'>
			<button
				type='button'
				onClick={() => {
					table.scroll.toCell('r0', 'c0', { align: { row: 'start', column: 'start' } })
				}}
			>
				Start
			</button>
			<button
				type='button'
				onClick={() => {
					table.scroll.toRow('r125', { align: 'center' })
				}}
			>
				Middle row
			</button>
			<button
				type='button'
				onClick={() => {
					table.scroll.toColumn('c17', { align: 'center' })
				}}
			>
				Middle column
			</button>
			<button
				type='button'
				onClick={() => {
					table.scroll.toCell('r249', 'c35')
				}}
			>
				Last cell
			</button>
		</div>
	)
}

export function VirtualizedScrollExample() {
	return (
		<DataGrid
			data={rows}
			columns={columns}
			layout={{ stickyHeader: true, maxHeight: '360px' }}
			virtualization={{ row: true, column: true }}
		>
			<ScrollControls />
			<DataGrid.Table />
		</DataGrid>
	)
}
