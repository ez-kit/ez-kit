import { createColumns, createTable } from '@ez-kit/data-grid-core'
import { tableFeatures } from '@tanstack/table-core'
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createDataGrid } from '../create-data-grid'
import { DataGridOptionsProvider } from '../data-grid-options-context'
import { prepareDataGridTable } from '../prepare-table'
import { TEST_FEATURES, testComponents } from '../test-utils'
import { useDataGrid } from '../use-data-grid'

import type { VirtualizationConfig } from '@ez-kit/data-grid-core'
import type { ReactNode } from 'react'

type RecordRow = { id: string }
const records: RecordRow[] = [{ id: 'r0' }]
const columns = createColumns<RecordRow>(
	Array.from({ length: 20 }, (_, i) => ({
		id: `c${String(i)}`,
		header: `Column ${String(i)}`,
		footer: `Total ${String(i)}`,
		accessorFn: (row: RecordRow) => `${row.id}-c${String(i)}`,
		width: 100,
	})),
)
const { DataGrid: Grid } = createDataGrid({ components: testComponents, features: TEST_FEATURES })
const content = <Grid.Table />

function Fixture({ virtualization }: { virtualization?: boolean | VirtualizationConfig }) {
	return (
		<Grid
			data={records}
			columns={columns}
			{...(virtualization === undefined ? {} : { virtualization })}
		>
			{content}
		</Grid>
	)
}

function leafIds(root: ParentNode, selector = 'thead th[data-column-id]'): (string | null)[] {
	return Array.from(root.querySelectorAll(selector), (cell) => cell.getAttribute('data-column-id'))
}

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe('column virtualization', () => {
	it.each([
		[undefined, undefined],
		[false, undefined],
		[{}, undefined],
		[{ enabled: false, row: true, column: true }, undefined],
		[true, { row: {} }],
		[{ row: true }, { row: {} }],
		[{ column: true }, { column: {} }],
		[
			{ row: true, column: true },
			{ row: {}, column: {} },
		],
		[{ row: { enabled: false, dynamic: true }, column: { overscan: 0 } }, { column: { overscan: 0 } }],
		[{ row: { dynamic: true }, column: { enabled: false } }, { row: { dynamic: true } }],
	] satisfies [boolean | VirtualizationConfig | undefined, unknown][])(
		'resolves axes for %j',
		(virtualization, expected) => {
			const { result } = renderHook(() =>
				useDataGrid({
					data: records,
					columns,
					features: TEST_FEATURES,
					...(virtualization === undefined ? {} : { virtualization }),
				}),
			)
			expect(result.current.grid.virtualization).toEqual(expected)
		},
	)

	it('applies the master switch over defaults and preserves prepared options', () => {
		function Wrapper({ children }: { children: ReactNode }) {
			return (
				<DataGridOptionsProvider defaults={{ virtualization: { row: { estimateSize: 64 }, column: true } }}>
					{children}
				</DataGridOptionsProvider>
			)
		}
		const { result, rerender } = renderHook(
			({ enabled }) => useDataGrid({ data: records, columns, features: TEST_FEATURES, virtualization: { enabled } }),
			{ wrapper: Wrapper, initialProps: { enabled: false } },
		)
		const scroll = result.current.scroll
		expect(result.current.grid.virtualization).toBeUndefined()
		rerender({ enabled: true })
		expect(result.current.grid.virtualization).toEqual({ row: { estimateSize: 64 }, column: {} })
		expect(result.current.scroll).toBe(scroll)
		const prepared = prepareDataGridTable(
			createTable({
				features: TEST_FEATURES,
				data: records,
				columns,
				virtualization: { column: { overscan: 0 } },
			}),
		)
		expect(prepared.grid.virtualization).toEqual({ column: { overscan: 0 } })
	})

	it('keeps bare true row-only over disabled or column-enabled defaults', () => {
		function Wrapper({ children }: { children: ReactNode }) {
			return (
				<DataGridOptionsProvider
					defaults={{
						virtualization: { enabled: false, column: true, row: { enabled: false, estimateSize: 64 } },
					}}
				>
					{children}
				</DataGridOptionsProvider>
			)
		}
		const { result } = renderHook(
			() => useDataGrid({ data: records, columns, features: TEST_FEATURES, virtualization: true }),
			{ wrapper: Wrapper },
		)
		expect(result.current.grid.virtualization).toEqual({ row: { estimateSize: 64 } })
	})

	it('shares the range across retained header, body and footer using the normal scrollport', () => {
		vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
		vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(2000)
		const { container, rerender } = render(<Fixture virtualization={{ column: { overscan: 0 } }} />)
		const scrollport = container.querySelector<HTMLElement>('[data-scrollport]')
		expect(scrollport).not.toBeNull()
		if (!scrollport) return
		expect(scrollport).not.toHaveAttribute('data-virtualized')
		expect(container.querySelector('table')).toHaveAttribute('aria-colcount', '20')
		expect(leafIds(container)).toEqual(['c0', 'c1', 'c2', 'c3'])
		scrollport.scrollLeft = 400
		fireEvent.scroll(scrollport)
		expect(leafIds(container)).toEqual(['c4', 'c5', 'c6', 'c7'])
		expect(leafIds(container, 'tbody td[data-column-id]')).toEqual(['c4', 'c5', 'c6', 'c7'])
		expect(container.querySelector('tbody td[data-column-id=c4]')).toHaveAttribute('aria-colindex', '5')
		expect(container.querySelector('tfoot td')).toHaveTextContent('Total 4')
		rerender(<Fixture virtualization={{ enabled: false, column: true }} />)
		expect(container.querySelector('[data-scrollport]')).toBe(scrollport)
		expect(container.querySelector('table')).not.toHaveAttribute('aria-colcount')
		expect(leafIds(container)).toHaveLength(20)
	})

	it('bounds mounted items and leaves renderers alone within a stable column range', () => {
		vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(350)
		vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(20_000)
		const onCell = vi.fn()
		const constructCell = vi.fn()
		const features = tableFeatures({ ...TEST_FEATURES, countCells: { initCellInstanceData: constructCell } })
		const composed = (
			<Grid.Table>
				<Grid.Header />
				<Grid.Body<RecordRow>>
					{({ row }) => (
						<Grid.Row row={row}>
							{({ cell }) => {
								onCell(cell.id)
								return <Grid.Cell cell={cell} />
							}}
						</Grid.Row>
					)}
				</Grid.Body>
			</Grid.Table>
		)
		const wider = [
			...columns,
			...createColumns<RecordRow>(
				Array.from({ length: 180 }, (_, i) => ({
					id: `extra${String(i)}`,
					accessorFn: (row: RecordRow) => row.id,
					width: 100,
				})),
			),
		]
		function Render({ wide }: { wide: boolean }) {
			return (
				<Grid
					data={records}
					features={features}
					columns={wide ? wider : columns}
					virtualization={{ column: { overscan: 0 } }}
				>
					{composed}
				</Grid>
			)
		}
		const { container, rerender } = render(<Render wide={false} />)
		const scrollport = container.querySelector<HTMLElement>('[data-scrollport]')
		if (!scrollport) throw new Error('Missing scrollport')
		expect(leafIds(container, 'tbody td[data-column-id]')).toHaveLength(4)
		// TanStack builds its complete cell model for each visited row, once. The DOM
		// has a separate bound and moving the window reuses these model cells.
		expect(constructCell).toHaveBeenCalledTimes(20)
		onCell.mockClear()
		scrollport.scrollLeft = 20
		fireEvent.scroll(scrollport)
		expect(onCell).not.toHaveBeenCalled()
		scrollport.scrollLeft = 800
		fireEvent.scroll(scrollport)
		expect(leafIds(container, 'tbody td[data-column-id]')).toEqual(['c8', 'c9', 'c10', 'c11'])
		expect(constructCell).toHaveBeenCalledTimes(20)
		rerender(<Render wide />)
		expect(leafIds(container, 'tbody td[data-column-id]')).toHaveLength(4)
		expect(container.querySelector('table')).toHaveAttribute('aria-colcount', '200')
	})

	it('reuses and cleans up the scroll listener on repeated mode changes', () => {
		const add = vi.spyOn(HTMLElement.prototype, 'addEventListener')
		const remove = vi.spyOn(HTMLElement.prototype, 'removeEventListener')
		const { container, rerender, unmount } = render(<Fixture virtualization={false} />)
		const scrollport = container.querySelector('[data-scrollport]')
		const count = (spy: typeof add) =>
			spy.mock.calls.filter(([event], index) => event === 'scroll' && spy.mock.contexts[index] === scrollport).length
		const base = count(add) - count(remove)
		for (let i = 0; i < 10; i++) {
			rerender(<Fixture virtualization={{ column: true }} />)
			expect(container.querySelector('[data-scrollport]')).toBe(scrollport)
			expect(count(add) - count(remove)).toBe(base)
			rerender(<Fixture virtualization={false} />)
			expect(count(add) - count(remove)).toBe(base)
		}
		unmount()
		expect(count(add)).toBe(count(remove))
	})

	it('splits a grouped header across pinned and scrolling regions', () => {
		vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(260)
		vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(2000)
		const grouped = createColumns<RecordRow>([
			{
				id: 'band',
				header: 'Band',
				columns: [
					{ id: 'start', accessorFn: (row) => row.id, width: 80 },
					...Array.from({ length: 10 }, (_, i) => ({
						id: `center${String(i)}`,
						accessorFn: (row: RecordRow) => row.id,
						width: 100,
					})),
					{ id: 'end', accessorFn: (row) => row.id, width: 80 },
				],
			},
		])
		const { container } = render(
			<Grid
				data={records}
				columns={grouped}
				initialState={{ columnPinning: { start: ['start'], end: ['end'] } }}
				virtualization={{ column: { overscan: 0 } }}
			/>,
		)
		const group = [...container.querySelectorAll<HTMLElement>('th[data-column-id=band]')]
		expect(group.map((element) => element.dataset.pinned ?? 'center')).toEqual(['start', 'center', 'end'])
		expect(group.map((element) => element.getAttribute('aria-colindex'))).toEqual(['1', '2', '12'])
		expect(group.map((element) => element.style.getPropertyValue('--dg-column-span'))).toEqual(['1', '1', '1'])
	})

	it('hydrates the bounded seed and then measures the actual scrollport', async () => {
		const fixture = <Fixture virtualization={{ column: { overscan: 0 } }} />
		const host = document.createElement('div')
		document.body.append(host)
		vi.stubGlobal('window', undefined)
		vi.stubGlobal('ResizeObserver', undefined)
		try {
			host.innerHTML = renderToString(fixture)
		} finally {
			vi.unstubAllGlobals()
		}
		expect(leafIds(host)).toEqual(['c0'])
		vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(310)
		vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(2000)
		const onRecoverableError = vi.fn()
		const root = hydrateRoot(host, fixture, { onRecoverableError })
		try {
			await waitFor(() => {
				expect(leafIds(host)).toEqual(['c0', 'c1', 'c2', 'c3'])
			})
			expect(onRecoverableError).not.toHaveBeenCalled()
		} finally {
			act(() => {
				root.unmount()
			})
			host.remove()
		}
	})
})
