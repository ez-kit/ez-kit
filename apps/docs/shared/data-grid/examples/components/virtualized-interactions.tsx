'use client'

import { createColumns } from '@ez-kit/data-grid-react'
import { useMemo, useState } from 'react'

import { DataGrid } from 'shared/DataGrid'

type RecordRow = { id: string; expanded: boolean }

const ROW_COUNT = 10_000
const COLUMN_COUNT = 24

function getRowId(row: RecordRow) {
	return row.id
}

const columns = createColumns<RecordRow>(
	Array.from({ length: COLUMN_COUNT }, (_, index) => {
		const id = `c${String(index)}`
		return {
			id,
			header: id,
			width: 100,
			accessorFn: (row: RecordRow) => (index === 1 ? 12 : `${row.id}:${id}`),
			...(index === 1
				? { cell: { type: 'number' } }
				: index === 4
					? {
							cell: {
								component: ({ value, row }: { value: unknown; row: RecordRow }) => (
									<span style={{ display: 'block', height: row.expanded ? 96 : 40 }}>{String(value)}</span>
								),
							},
						}
					: {}),
		}
	}),
)

export function VirtualizedInteractionsExample() {
	const [expanded, setExpanded] = useState(true)
	const [prepended, setPrepended] = useState(false)
	const [dynamic, setDynamic] = useState(true)
	const [mounted, setMounted] = useState(true)
	const [saves, setSaves] = useState(0)
	const [filterValue, setFilterValue] = useState('')
	const data = useMemo(() => {
		const rows = Array.from({ length: ROW_COUNT }, (_, index) => ({
			id: `r${String(index)}`,
			expanded: expanded && index === 0,
		}))
		return prepended ? [{ id: 'prepended', expanded: false }, ...rows] : rows
	}, [expanded, prepended])

	return (
		<section data-testid='interactions-fixture'>
			<button
				type='button'
				onClick={() => {
					setExpanded(!expanded)
				}}
			>
				Replace data
			</button>
			<button
				type='button'
				onClick={() => {
					setPrepended(true)
				}}
			>
				Prepend row
			</button>
			<button
				type='button'
				onClick={() => {
					setDynamic(!dynamic)
				}}
			>
				Toggle measured heights
			</button>
			<button type='button'>Outside</button>
			<button
				type='button'
				onClick={() => {
					setMounted(!mounted)
				}}
			>
				Toggle grid mount
			</button>
			<output aria-label='Save count'>{saves}</output>
			<output aria-label='Applied filter'>{filterValue}</output>
			{mounted ? (
				<div style={{ width: 330 }}>
					<DataGrid
						data={data}
						columns={columns}
						getRowId={getRowId}
						layout={{ stickyHeader: true, maxHeight: '360px' }}
						filtering={{
							manual: true,
							debounce: 700,
							onChange: (filters) => {
								setFilterValue(String(filters[0]?.value ?? ''))
							},
						}}
						editing={{
							mode: 'cell',
							onSave: () => {
								setSaves((count) => count + 1)
							},
						}}
						virtualization={{
							row: { dynamic, estimateSize: 64, overscan: 3 },
							column: { overscan: 0 },
						}}
					>
						<DataGrid.Table>
							<DataGrid.Header>
								{({ headerGroup }) => (
									<DataGrid.HeaderRow headerGroup={headerGroup}>
										{({ header }) => (
											<DataGrid.HeaderCell header={header}>
												{({ label, filter }) =>
													header.column.id === 'c0' ? (
														<>
															{label}
															{filter}
														</>
													) : (
														label
													)
												}
											</DataGrid.HeaderCell>
										)}
									</DataGrid.HeaderRow>
								)}
							</DataGrid.Header>
							<DataGrid.Body />
						</DataGrid.Table>
					</DataGrid>
				</div>
			) : null}
		</section>
	)
}
