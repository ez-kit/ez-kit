import { act, fireEvent } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import { createDataGrid } from '../create-data-grid'
import { createColumns } from '../react-columns'
import { TEST_FEATURES, renderGrid, renderWithComponents, testComponents } from '../test-utils'

import { useDataGridRow } from './composition-context'
import { DataGrid } from './data-grid'
import { VirtualProvider } from './virtual-context'

import type { DndAdapter } from './dnd'
import type {
	DataGridBodyRenderArgs,
	DataGridCellProps,
	DataGridFooterRenderArgs,
	DataGridFooterRowRenderArgs,
	DataGridHeaderRenderArgs,
	DataGridHeaderRowRenderArgs,
	DataGridRowRenderArgs,
	DataGridRowScope,
	DataGridTableRenderArgs,
} from '../index'
import type { Virtualizer } from '@tanstack/react-virtual'

type Record = { id: string; name: string; total: number }

const data: Record[] = [
	{ id: 'alice', name: 'Alice', total: 14 },
	{ id: 'bob', name: 'Bob', total: 24 },
]
const columns = createColumns<Record>([
	{ accessorKey: 'name', header: 'Name', footer: 'Total' },
	{ accessorKey: 'total', header: 'Value', footer: '38' },
])

describe('grid-owned item composition', () => {
	it('renders one callback per item and retains leaf wrappers', () => {
		const { container } = renderWithComponents(
			<DataGrid
				features={TEST_FEATURES}
				data={data}
				columns={columns}
				selection
			>
				<DataGrid.Table<Record>>
					{({ table }) => (
						<>
							<caption>{table.getRowModel().rows.length} records</caption>
							<DataGrid.Header<Record>>
								{({ headerGroup }) => (
									<DataGrid.HeaderRow headerGroup={headerGroup}>
										{({ header }) => <DataGrid.HeaderCell header={header} />}
									</DataGrid.HeaderRow>
								)}
							</DataGrid.Header>
							<DataGrid.Body<Record>>
								{({ row }) => (
									<DataGrid.Row row={row}>
										{({ cell }) => <DataGrid.Cell cell={cell}>{({ content }) => <em>{content}</em>}</DataGrid.Cell>}
									</DataGrid.Row>
								)}
							</DataGrid.Body>
							<DataGrid.Footer<Record>>
								{({ footerGroup }) => (
									<DataGrid.FooterRow footerGroup={footerGroup}>
										{({ header }) => <DataGrid.FooterCell header={header} />}
									</DataGrid.FooterRow>
								)}
							</DataGrid.Footer>
						</>
					)}
				</DataGrid.Table>
			</DataGrid>,
		)

		expect(Array.from(container.querySelectorAll('thead th')).map((node) => node.textContent)).toEqual([
			'',
			'Name',
			'Value',
		])
		expect(Array.from(container.querySelectorAll('tbody em')).map((node) => node.textContent)).toEqual([
			'',
			'Alice',
			'14',
			'',
			'Bob',
			'24',
		])
		expect(container.querySelectorAll('tbody em input[type="checkbox"]')).toHaveLength(2)
		expect(Array.from(container.querySelectorAll('tfoot td')).map((node) => node.textContent)).toEqual([
			'',
			'Total',
			'38',
		])
	})

	it('attaches a single custom root and composes click handlers and refs', () => {
		const resolveClick = vi.fn()
		const customClick = vi.fn()
		const ref = vi.fn()
		function CustomRow() {
			const { row, rowProps } = useDataGridRow<Record>({
				ref,
				onClick: (event) => {
					customClick(row.id)
					event.preventDefault()
				},
			})
			return (
				<tr
					{...rowProps}
					data-testid='custom'
				>
					<DataGrid.RowCells />
				</tr>
			)
		}
		const view = renderWithComponents(
			<StrictMode>
				<DataGrid
					features={TEST_FEATURES}
					data={data}
					columns={columns}
					getRowId={(record) => record.id}
					rowProps={() => ({ onClick: resolveClick })}
					pinning={{ row: true }}
					initialState={{ rowPinning: { top: ['alice'], bottom: [] } }}
				>
					<DataGrid.Table>
						<DataGrid.Header />
						<DataGrid.Body<Record>>
							{({ row }) => (row.id === 'alice' ? <CustomRow /> : <DataGrid.Row row={row} />)}
						</DataGrid.Body>
					</DataGrid.Table>
				</DataGrid>
			</StrictMode>,
		)
		const node = view.getByTestId('custom')
		expect(node.parentElement?.tagName).toBe('TBODY')
		expect(node).toHaveAttribute('data-row-id', 'alice')
		expect(node).toHaveAttribute('data-pinned', 'top')
		expect(node).toHaveTextContent('Alice14')
		expect(view.container.querySelectorAll('tbody tr[data-row-id]')).toHaveLength(2)
		act(() => {
			fireEvent.click(node)
		})
		expect(customClick).toHaveBeenCalledExactlyOnceWith('alice')
		expect(resolveClick).not.toHaveBeenCalled()
		expect(ref).toHaveBeenLastCalledWith(node)
		view.unmount()
		expect(ref).toHaveBeenLastCalledWith(null)
		expect(ref.mock.calls.flat().filter(Boolean)).toHaveLength(
			ref.mock.calls.flat().filter((node) => node === null).length,
		)
	})
})

describe('item contracts', () => {
	it('infers each explicit item and removes collection arrays from its callbacks', () => {
		type Item = { id: string }
		expectTypeOf<DataGridTableRenderArgs<Item>>().toHaveProperty('table')
		expectTypeOf<DataGridTableRenderArgs<Item>>().not.toHaveProperty('rows')
		expectTypeOf<DataGridTableRenderArgs<Item>>().not.toHaveProperty('headerGroups')
		expectTypeOf<DataGridBodyRenderArgs<Item>['row']['original']>().toEqualTypeOf<Item>()
		expectTypeOf<DataGridBodyRenderArgs<Item>>().not.toHaveProperty('rows')
		expectTypeOf<DataGridBodyRenderArgs<Item>>().not.toHaveProperty('content')
		expectTypeOf<DataGridRowRenderArgs<Item>['cell']['row']['original']>().toEqualTypeOf<Item>()
		expectTypeOf<DataGridRowRenderArgs<Item>>().not.toHaveProperty('cells')
		expectTypeOf<DataGridRowRenderArgs<Item>>().not.toHaveProperty('content')
		expectTypeOf<DataGridHeaderRenderArgs<Item>>().toHaveProperty('headerGroup')
		expectTypeOf<DataGridHeaderRenderArgs<Item>>().not.toHaveProperty('headerGroups')
		expectTypeOf<DataGridHeaderRowRenderArgs<Item>>().toHaveProperty('header')
		expectTypeOf<DataGridHeaderRowRenderArgs<Item>>().not.toHaveProperty('headers')
		expectTypeOf<DataGridFooterRenderArgs<Item>>().toHaveProperty('footerGroup')
		expectTypeOf<DataGridFooterRenderArgs<Item>>().not.toHaveProperty('footerGroups')
		expectTypeOf<DataGridFooterRowRenderArgs<Item>>().toHaveProperty('header')
		expectTypeOf<DataGridFooterRowRenderArgs<Item>>().not.toHaveProperty('headers')
		expectTypeOf<DataGridCellProps<Item>>().not.toHaveProperty('row')
		expectTypeOf<DataGridRowScope<Item>>().not.toHaveProperty('content')
	})
})

describe('row scope identity', () => {
	it('keeps standalone rows in a nested grid isolated when row IDs match', () => {
		const outer = [{ id: 'alice', name: 'Outer', total: 14 }]
		const inner = [{ id: 'alice', name: 'Inner', total: 24 }]
		const { getByText } = renderWithComponents(
			<DataGrid
				features={TEST_FEATURES}
				data={outer}
				columns={columns}
			>
				<DataGrid.Table>
					<DataGrid.Body<Record>>
						{({ row }) => (
							<DataGrid.Row row={row}>
								{({ cell }) => (
									<DataGrid.Cell cell={cell}>
										{({ content }) => (
											<>
												{content}
												{cell.column.id === 'name' && (
													<DataGrid
														features={TEST_FEATURES}
														data={inner}
														columns={columns}
													>
														<DataGrid.Table<Record>>
															{({ table }) => {
																const nested = table.getRowModel().rows[0]
																return <tbody>{nested && <DataGrid.Row row={nested} />}</tbody>
															}}
														</DataGrid.Table>
													</DataGrid>
												)}
											</>
										)}
									</DataGrid.Cell>
								)}
							</DataGrid.Row>
						)}
					</DataGrid.Body>
				</DataGrid.Table>
			</DataGrid>,
		)
		expect(getByText('Outer')).toBeInTheDocument()
		expect(getByText('Inner')).toBeInTheDocument()
	})

	it('keeps creating fields stable across changes to the vertical window', () => {
		const renderEditor = vi.fn()
		function CreateName() {
			renderEditor()
			return <input aria-label='New name' />
		}
		const editable = createColumns<Record>([{ accessorKey: 'name', creating: { component: CreateName } }])
		const creating = { mode: 'pin-row', onSave: () => {} } as const
		const body = <DataGrid.Body />
		function fixture(index: number) {
			const start = index * 40
			const window = {
				getVirtualItems: () => [{ index, start, end: start + 40, size: 40 }],
				getTotalSize: () => 80,
			} as unknown as Virtualizer<HTMLDivElement, Element>
			return (
				<DataGrid
					features={TEST_FEATURES}
					data={data}
					columns={editable}
					creating={creating}
				>
					<DataGrid.Table>
						<VirtualProvider rowVirtualizer={window}>{body}</VirtualProvider>
					</DataGrid.Table>
				</DataGrid>
			)
		}
		const { getByRole, getByText, rerender } = renderWithComponents(fixture(0))
		const editor = getByRole('textbox', { name: 'New name' })
		expect(renderEditor).toHaveBeenCalled()
		renderEditor.mockClear()
		rerender(fixture(1))
		expect(getByText('Bob')).toBeInTheDocument()
		expect(getByRole('textbox', { name: 'New name' })).toBe(editor)
		expect(renderEditor).not.toHaveBeenCalled()
	})

	it('composes the measuring, sortable and user refs through StrictMode cleanup', () => {
		const events: string[] = []
		const sortableRef = (node: HTMLElement | null) => {
			events.push(node ? 'drag attach' : 'drag detach')
		}
		const customRef = (node: HTMLElement | null) => {
			if (!node) return
			events.push('custom attach')
			return () => {
				events.push('custom detach')
			}
		}
		const adapter: DndAdapter = {
			Provider: ({ children }) => <>{children}</>,
			useSortableItem: (spec) => ({
				ref: spec.axis === 'row' ? sortableRef : () => {},
				handleRef: () => {},
				isDragging: false,
			}),
		}
		const { DataGrid: BoundGrid } = createDataGrid({ components: testComponents, dnd: adapter })
		function CustomRow() {
			const { rowProps } = useDataGridRow<Record>({ ref: customRef })
			return (
				<tr
					{...rowProps}
					data-testid='custom'
				>
					<BoundGrid.RowCells />
				</tr>
			)
		}
		const oneRow = [{ id: 'alice', name: 'Alice', total: 14 }]
		const { getByTestId, unmount } = renderWithComponents(
			<StrictMode>
				<BoundGrid
					features={TEST_FEATURES}
					data={oneRow}
					columns={columns}
					getRowId={(record) => record.id}
					pinning={{ row: true }}
					initialState={{ rowPinning: { top: ['alice'], bottom: [] } }}
					ordering={{ row: true }}
				>
					<BoundGrid.Table>
						<BoundGrid.Header />
						<BoundGrid.Body>{() => <CustomRow />}</BoundGrid.Body>
					</BoundGrid.Table>
				</BoundGrid>
			</StrictMode>,
		)
		expect(getByTestId('custom').style.getPropertyValue('--dg-row-pin-offset')).toBe('0px')
		unmount()
		const pairs = events.length / 4
		expect(pairs).toBeGreaterThanOrEqual(1)
		expect(events).toEqual(
			Array.from({ length: pairs }).flatMap(() => ['drag attach', 'custom attach', 'custom detach', 'drag detach']),
		)
	})

	it('keeps state on moves and reflects new model data under retained item JSX', () => {
		function CustomRow() {
			const { row, rowProps } = useDataGridRow<Record>()
			const [count, setCount] = useState(0)
			return (
				<tr {...rowProps}>
					<DataGrid.RowCells<Record>>
						{({ cell }) => (
							<DataGrid.Cell cell={cell}>
								{({ content }) => (
									<>
										{content}
										{cell.column.id === 'name' && (
											<button
												type='button'
												onClick={() => {
													setCount(count + 1)
												}}
											>
												{row.original.name} count {count}
											</button>
										)}
									</>
								)}
							</DataGrid.Cell>
						)}
					</DataGrid.RowCells>
				</tr>
			)
		}

		const mountedItem = <CustomRow />
		const { container, table, getByRole } = renderGrid(
			{ data, columns, getRowId: (row) => row.id, pinning: { row: true }, sorting: true },
			<DataGrid.Table>
				<DataGrid.Body<Record>>{() => mountedItem}</DataGrid.Body>
			</DataGrid.Table>,
		)
		const rows = () => [...container.querySelectorAll('tbody tr[data-row-id]')]
		const alice = rows()[0]
		fireEvent.click(getByRole('button', { name: 'Alice count 0' }))
		act(() => {
			table.setSorting([{ id: 'name', desc: true }])
		})
		expect(rows()[1]).toBe(alice)
		expect(getByRole('button', { name: 'Alice count 1' })).toBeVisible()
		act(() => {
			table.setRowPinning({ top: ['alice'], bottom: [] })
		})
		expect(rows()[0]).toBe(alice)
		expect(alice).toHaveAttribute('data-pinned', 'top')
		act(() => {
			table.setData([
				{ id: 'alice', name: 'Alicia', total: 15 },
				{ id: 'bob', name: 'Bob', total: 24 },
			])
		})
		expect(rows()[0]).toBe(alice)
		expect(getByRole('button', { name: 'Alicia count 1' })).toBeVisible()
	})
})
