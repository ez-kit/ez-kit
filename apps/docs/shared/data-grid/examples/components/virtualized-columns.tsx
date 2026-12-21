'use client'

import { createColumns } from '@ez-kit/data-grid-react'
import { useMemo, useState } from 'react'

import { DataGrid } from 'shared/DataGrid'

type FixtureRow = { id: string }
type Counter = 'rowIds' | 'accessorCalls' | 'rendererCalls'
type MetricsWindow = Window & { gridMetrics?: Record<Counter, number> }

function count(metric: Counter) {
	const counters = typeof window === 'undefined' ? undefined : (window as MetricsWindow).gridMetrics
	if (counters) counters[metric]++
}

function getRowId(row: FixtureRow) {
	count('rowIds')
	return row.id
}

function makeColumn(id: string, width: number, pinning?: 'start' | 'end') {
	return {
		id,
		header: id,
		footer: `Total ${id}`,
		width,
		...(pinning === undefined ? {} : { pinning }),
		accessorFn: (row: FixtureRow) => {
			count('accessorCalls')
			return `${row.id}:${id}`
		},
		cell: {
			component: ({ value }: { value: unknown }) => {
				count('rendererCalls')
				return typeof value === 'string' ? value : null
			},
		},
	}
}

function dimension(params: URLSearchParams, name: string, fallback: number, max: number) {
	const raw = params.get(name)
	const value = raw === null ? fallback : Number(raw)
	return Number.isSafeInteger(value) && value > 0 && value <= max ? value : fallback
}

export function VirtualizedColumnsExample() {
	const [params] = useState(() => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search))
	const [narrow, setNarrow] = useState(params.get('width') !== 'wide')
	const [visible, setVisible] = useState(params.get('hidden') !== '1')
	const [mode, setMode] = useState(params.get('mode') ?? 'columns')
	const [hiddenColumns, setHiddenColumns] = useState<Record<string, boolean>>({})
	const rowCount = dimension(params, 'rows', 20, 100_000)
	const columnCount = dimension(params, 'columns', 20, 1000)
	const virtualRows = mode === 'rows' || mode === 'both'
	const virtualColumns = mode === 'columns' || mode === 'both'
	const rtl = params.get('rtl') === '1'
	const pins = params.get('pins') !== 'off'
	const controls = params.get('controls') === '1'
	const mixed = params.get('mixed') === '1'
	const grouped = params.get('grouped') === '1'
	const pinRows = params.get('pinRows') === '1'
	const exact = params.get('exact') === '1'
	const data = useMemo(() => Array.from({ length: rowCount }, (_, index) => ({ id: `r${String(index)}` })), [rowCount])
	const columns = useMemo(() => {
		const center = Array.from({ length: columnCount }, (_, index) => {
			const column = makeColumn(`c${String(index)}`, 100)
			if (!mixed) return column
			const variants = [100, 92.5, { default: 84.5, min: 70, max: 115.5 }, { min: 70.5 }]
			return { ...column, width: variants[index % variants.length] ?? column.width }
		})
		const leaves = grouped ? [{ id: 'group', header: 'Center columns', columns: center }] : center
		return createColumns<FixtureRow>(
			pins ? [makeColumn('start', 80, 'start'), ...leaves, makeColumn('end', 60, 'end')] : leaves,
		)
	}, [columnCount, grouped, mixed, pins])
	const grid = (
		<DataGrid
			data={data}
			getRowId={getRowId}
			columns={columns}
			{...(rtl ? { direction: 'rtl' } : {})}
			{...(controls ? { state: { columnVisibility: hiddenColumns } } : {})}
			{...(pinRows
				? {
						pinning: { row: { top: true, bottom: true } },
						initialState: { rowPinning: { top: ['r0'], bottom: [`r${String(rowCount - 1)}`] } },
					}
				: {})}
			layout={{
				stickyHeader: true,
				stickyFooter: true,
				...(virtualRows ? { maxHeight: '420px' } : {}),
				// The geometry fixtures control the measured viewport independently of the kit's frame.
				...(exact ? { classNames: { scroll: 'border-0!', wrapper: '[&_[data-slot=table-root]]:px-0!' } } : {}),
			}}
			virtualization={{
				row: virtualRows ? { estimateSize: 44, overscan: 5 } : false,
				column: virtualColumns ? { overscan: params.get('overscan') === '0' ? 0 : 3 } : false,
			}}
		/>
	)

	return (
		<section
			data-testid='column-window-fixture'
			dir={rtl ? 'rtl' : 'ltr'}
			style={{ width: narrow ? 540 : 2400, fontFamily: 'Arial, sans-serif' }}
		>
			<button
				type='button'
				onClick={() => {
					setNarrow(!narrow)
				}}
			>
				{narrow ? 'Widen' : 'Narrow'}
			</button>
			{controls ? (
				<>
					<button
						type='button'
						onClick={() => {
							setVisible(!visible)
						}}
					>
						{visible ? 'Hide grid' : 'Show grid'}
					</button>
					<button
						type='button'
						onClick={() => {
							setMode(virtualColumns ? 'off' : 'columns')
						}}
					>
						Toggle column window
					</button>
					<button
						type='button'
						onClick={() => {
							setHiddenColumns((columns) => ({ ...columns, c0: false }))
						}}
					>
						Hide c0
					</button>
					<button
						type='button'
						onClick={() => {
							setHiddenColumns((columns) => ({ ...columns, c40: false }))
						}}
					>
						Hide c40
					</button>
				</>
			) : null}
			{controls ? <div hidden={!visible}>{grid}</div> : grid}
		</section>
	)
}
