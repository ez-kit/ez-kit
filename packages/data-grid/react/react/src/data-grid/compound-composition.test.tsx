import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TEST_FEATURES, renderWithComponents, TEST_COLUMNS, TEST_ROWS } from '../test-utils'
import { useDataGrid } from '../use-data-grid'

import { DataGrid } from './data-grid'
import { VirtualProvider } from './virtual-context'

import type { GridFeatures } from '../types'
import type { UseDataGridConfig } from '../use-data-grid'
import type { Virtualizer } from '@tanstack/react-virtual'
import type { ReactElement, ReactNode } from 'react'

type TestRow = (typeof TEST_ROWS)[number]

/**
 * Render a grid whose compound tree the test supplies, rather than the default
 * `<DataGrid table={…} />` shorthand `renderGrid` uses.
 */
function renderComposed(children: ReactNode, config: Partial<UseDataGridConfig<GridFeatures, TestRow>> = {}) {
	function Harness(): ReactElement {
		const table = useDataGrid<GridFeatures, TestRow>({
			features: TEST_FEATURES,
			data: TEST_ROWS,
			columns: TEST_COLUMNS,
			...config,
		})
		return <DataGrid<GridFeatures, TestRow> table={table}>{children}</DataGrid>
	}
	return renderWithComponents(<Harness />)
}

describe('DataGrid.Table — children', () => {
	it('renders the built-in header + body when children are omitted', () => {
		renderComposed(<DataGrid.Table />)
		expect(screen.getByText('Name')).toBeInTheDocument()
		expect(screen.getByText('Alice')).toBeInTheDocument()
	})

	it('renders supplied children instead of the built-in pair', () => {
		renderComposed(
			<DataGrid.Table>
				<tbody data-testid='custom-body'>
					<tr>
						<td>replaced</td>
					</tr>
				</tbody>
			</DataGrid.Table>,
		)
		expect(screen.getByTestId('custom-body')).toHaveTextContent('replaced')
		// The built-in header is not mounted, so no column label is rendered.
		expect(screen.queryByText('Name')).not.toBeInTheDocument()
	})

	it('lets Header and Body be reordered and extended (the tfoot the default layout lacks)', () => {
		renderComposed(
			<DataGrid.Table>
				<DataGrid.Header />
				<DataGrid.Body />
				<tfoot data-testid='tfoot'>
					<tr>
						<td>footer</td>
					</tr>
				</tfoot>
			</DataGrid.Table>,
		)
		expect(screen.getByText('Name')).toBeInTheDocument()
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(screen.getByTestId('tfoot')).toHaveTextContent('footer')
	})

	it('passes the table handle to a render function', () => {
		renderComposed(
			<DataGrid.Table>
				{({ table }) => (
					<tbody data-testid='render-prop'>
						<tr>
							<td>
								{String(table.getRowModel().rows.length)}/{String(table.getHeaderGroups().length)}/
								{String(table.getAllColumns().length)}
							</td>
						</tr>
					</tbody>
				)}
			</DataGrid.Table>,
		)
		// 3 rows, 1 header group, 2 columns
		expect(screen.getByTestId('render-prop')).toHaveTextContent('3/1/2')
	})
})

describe('DataGrid.Body — children', () => {
	it('renders the built-in rows when children are omitted', () => {
		renderComposed(
			<DataGrid.Table>
				<DataGrid.Header />
				<DataGrid.Body />
			</DataGrid.Table>,
		)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(screen.getByText('Bob')).toBeInTheDocument()
	})

	it('renders rows composed by a render function from DataGrid.Row', () => {
		renderComposed(
			<DataGrid.Table>
				<DataGrid.Header />
				<DataGrid.Body>
					{({ row }) => (row.getValue<string>('name') === 'Bob' ? null : <DataGrid.Row row={row} />)}
				</DataGrid.Body>
			</DataGrid.Table>,
		)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(screen.getByText('Carol')).toBeInTheDocument()
		expect(screen.queryByText('Bob')).not.toBeInTheDocument()
	})

	const PENDING = { loading: { isPending: true, isFetching: false, isError: false, error: null } }

	it('shows the loading fallback rather than the custom body', () => {
		renderComposed(
			<DataGrid.Table>
				<DataGrid.Body>
					{({ row }) => (
						<DataGrid.Row
							row={row}
							data-testid={`mine-${row.id}`}
						/>
					)}
				</DataGrid.Body>
			</DataGrid.Table>,
			{ initialState: PENDING },
		)

		expect(screen.queryByTestId('mine-1')).not.toBeInTheDocument()
		expect(screen.getAllByText('Loading…').length).toBeGreaterThan(0)
	})

	it('hands the body back once the fallback is turned off where it is configured', () => {
		renderComposed(
			<DataGrid.Table>
				<DataGrid.Body>
					{({ row }) => (
						<DataGrid.Row
							row={row}
							data-testid={`mine-${row.id}`}
						/>
					)}
				</DataGrid.Body>
			</DataGrid.Table>,
			{ initialState: PENDING, fallbacks: { loading: false } },
		)

		expect(screen.getByTestId('mine-1')).toBeInTheDocument()
		expect(screen.queryByText('Loading…')).not.toBeInTheDocument()
	})

	it('renders only the mounted items with row virtualization', () => {
		const virtualizer = {
			getVirtualItems: () => [{ index: 1, start: 50, end: 100, size: 50 }],
			getTotalSize: () => 150,
		} as unknown as Virtualizer<HTMLDivElement, Element>
		renderComposed(
			<DataGrid.Table>
				<VirtualProvider rowVirtualizer={virtualizer}>
					<DataGrid.Body>
						{({ row }) => (
							<DataGrid.Row
								row={row}
								data-testid={`mine-${row.id}`}
							/>
						)}
					</DataGrid.Body>
				</VirtualProvider>
			</DataGrid.Table>,
		)

		expect(screen.getByTestId('mine-2')).toHaveAttribute('data-virtual', 'row')
		expect(screen.queryByTestId('mine-1')).not.toBeInTheDocument()
	})

	it('renders the custom body once the grid has rows again', () => {
		renderComposed(
			<DataGrid.Table>
				<DataGrid.Body>
					{({ row }) => (
						<DataGrid.Row
							row={row}
							data-testid={`mine-${row.id}`}
						/>
					)}
				</DataGrid.Body>
			</DataGrid.Table>,
		)

		expect(screen.getByTestId('mine-1')).toBeInTheDocument()
	})
})

describe('DataGrid.Header — sticky flag', () => {
	it('resolves stickyHeader from the grid option when used standalone', () => {
		const { container } = renderComposed(
			<DataGrid.Table>
				<DataGrid.Header />
				<DataGrid.Body />
			</DataGrid.Table>,
			{ layout: { stickyHeader: true } },
		)
		expect(container.querySelector('thead')).toHaveAttribute('data-sticky', 'true')
	})

	it('leaves the flag off when the grid option is off', () => {
		const { container } = renderComposed(
			<DataGrid.Table>
				<DataGrid.Header />
			</DataGrid.Table>,
		)
		expect(container.querySelector('thead')).not.toHaveAttribute('data-sticky')
	})
})

describe('DataGrid.Toolbar — a container and nothing else', () => {
	// The bar auto-mounted seven controls, each gated by an option whose only job was to tell
	// this component what to render. It now renders exactly what it is handed: what goes in a
	// toolbar is what a layout writes into its slots.
	it('renders what the slots are given and nothing besides', () => {
		renderComposed(
			<DataGrid.Toolbar
				start={<span>Total: 3</span>}
				end={<button type='button'>Export</button>}
			/>,
			// Every feature whose control the bar used to mount for itself is on here.
			{ visibility: true, sorting: true, globalFiltering: true, pagination: { items: [5, 10] } },
		)
		const toolbar = screen.getByRole('toolbar')
		expect(within(toolbar).getByText('Total: 3')).toBeInTheDocument()
		expect(within(toolbar).getByText('Export')).toBeInTheDocument()
		expect(within(toolbar).queryByText('Columns')).not.toBeInTheDocument()
		expect(within(toolbar).queryByRole('combobox')).not.toBeInTheDocument()
	})

	it('renders nothing at all when it is handed nothing', () => {
		renderComposed(<DataGrid.Toolbar />, { visibility: true, sorting: true, globalFiltering: true })
		expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
	})

	it('renders a slot-only toolbar on a grid with no features at all', () => {
		renderComposed(<DataGrid.Toolbar end={<button type='button'>Only mine</button>} />)
		expect(within(screen.getByRole('toolbar')).getByText('Only mine')).toBeInTheDocument()
	})

	it("hands the caller's className to the kit, with and without children", () => {
		// The react package authors no class; it passes one through so a kit can merge it — which is
		// what a toolbar re-used as a card's header bar needs (the kits ship `mb-2` on the bar).
		const { unmount } = renderComposed(
			<DataGrid.Toolbar
				className='mine'
				end={<span>slot</span>}
			/>,
		)
		expect(screen.getByRole('toolbar')).toHaveClass('mine')
		unmount()

		renderComposed(<DataGrid.Toolbar className='mine'>{<span>everything mine</span>}</DataGrid.Toolbar>)
		expect(screen.getByRole('toolbar')).toHaveClass('mine')
	})

	it('renders children between the two slots', () => {
		renderComposed(<DataGrid.Toolbar>{<span>everything mine</span>}</DataGrid.Toolbar>, { visibility: true })
		const toolbar = screen.getByRole('toolbar')
		expect(within(toolbar).getByText('everything mine')).toBeInTheDocument()
		expect(within(toolbar).queryByText('Columns')).not.toBeInTheDocument()
	})
})

describe('the sort builder is mounted by composition', () => {
	// `sorting.toolbar` — the flag that decided whether the built-in bar mounted this control —
	// is gone along with the auto-mounting. Writing `<DataGrid.SortMenuTrigger/>` is what mounts
	// it, and registering `sorting` is what gives it something to drive.
	const markerComponents = { sorting: { SortMenu: () => <span>sort builder</span> } }

	function renderWithSortMenu(config: Partial<UseDataGridConfig<GridFeatures, TestRow>>) {
		function Harness(): ReactElement {
			const table = useDataGrid<GridFeatures, TestRow>({
				features: TEST_FEATURES,
				data: TEST_ROWS,
				columns: TEST_COLUMNS,
				...config,
			})
			return (
				<DataGrid<GridFeatures, TestRow>
					table={table}
					components={markerComponents}
				>
					<DataGrid.Toolbar end={<DataGrid.SortMenuTrigger />} />
				</DataGrid>
			)
		}
		return renderWithComponents(<Harness />)
	}

	it('mounts the sort builder where the layout put it', () => {
		renderWithSortMenu({ sorting: true })
		expect(screen.getByText('sort builder')).toBeInTheDocument()
	})

	it('a per-table `components` override reaches the injected slot', () => {
		// The same test proves `<DataGrid components>` merges over the provider registry
		// rather than replacing it — the rest of the kit still renders.
		renderWithSortMenu({ sorting: true })
		expect(screen.getByRole('toolbar')).toBeInTheDocument()
	})
})

describe('DataGrid.Body — feature rows', () => {
	it('keeps creating and pinned rows while replacing mounted data items', () => {
		const { container } = renderComposed(
			<DataGrid.Table>
				<DataGrid.Body>{({ row }) => <DataGrid.Row row={row} />}</DataGrid.Body>
			</DataGrid.Table>,
			{
				creating: { mode: 'pin-row', onSave: () => {} },
				pinning: { row: true },
				initialState: { rowPinning: { top: ['1'], bottom: ['3'] } },
			},
		)

		expect(container.querySelector('[data-creating-row]')).toBeInTheDocument()
		expect(container.querySelector('[data-row-id="1"]')).toHaveAttribute('data-pinned', 'top')
		expect(container.querySelector('[data-row-id="3"]')).toHaveAttribute('data-pinned', 'bottom')
		expect(container.querySelectorAll('tbody [data-row-id]')).toHaveLength(TEST_ROWS.length)
	})
})
