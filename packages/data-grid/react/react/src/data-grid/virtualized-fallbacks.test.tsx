import { createColumns } from '@ez-kit/data-grid-core'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { createDataGrid } from '../create-data-grid'
import { TEST_FEATURES, testComponents } from '../test-utils'

import { useDataGridRow } from './composition-context'
import { VirtualRefetchOverlay } from './refetch-overlay'
import { VirtualProvider } from './virtual-context'

import type { UseDataGridConfig } from '../use-data-grid'
import type { Virtualizer } from '@tanstack/react-virtual'

type Person = { id: number; name: string }
const DATA: Person[] = [
	{ id: 1, name: 'Alice' },
	{ id: 2, name: 'Bob' },
]
const COLUMNS = createColumns<Person>([{ accessorKey: 'name', header: 'Name', footer: 'People' }])
const { DataGrid: Grid } = createDataGrid({ components: testComponents })

// jsdom has no viewport; fix the window while keeping Body and VirtualBody real.
const virtualizer = {
	getVirtualItems: () =>
		DATA.map((_, index) => ({ index, start: index * 40, end: (index + 1) * 40, size: 40, key: index, lane: 0 })),
	getTotalSize: () => 80,
} as unknown as Virtualizer<HTMLDivElement, Element>

function CustomRow() {
	const { rowProps } = useDataGridRow<Person>()
	return (
		<tr
			{...rowProps}
			data-testid='custom-row'
		>
			<Grid.RowCells />
		</tr>
	)
}

function Fixture({
	composed,
	...props
}: Partial<UseDataGridConfig<typeof TEST_FEATURES, Person>> & { composed?: boolean }) {
	return (
		<Grid
			features={TEST_FEATURES}
			data={DATA}
			columns={COLUMNS}
			virtualization
			{...props}
		>
			<Grid.Table>
				<Grid.Header />
				<VirtualProvider rowVirtualizer={virtualizer}>
					{composed ? <Grid.Body>{() => <CustomRow />}</Grid.Body> : <Grid.Body />}
				</VirtualProvider>
				{composed ? <Grid.Footer /> : null}
			</Grid.Table>
		</Grid>
	)
}

describe('virtualized fallbacks', () => {
	it.each([
		{ mode: 'ordinary', virtualization: false, inScrollport: true },
		{ mode: 'rows', virtualization: true, inScrollport: false },
		{ mode: 'columns', virtualization: { column: true }, inScrollport: false },
		{ mode: 'both axes', virtualization: { row: true, column: true }, inScrollport: false },
	] as const)('renders a single refetch overlay in $mode mode', ({ virtualization, inScrollport }) => {
		render(
			<Grid
				features={TEST_FEATURES}
				data={DATA}
				columns={COLUMNS}
				virtualization={virtualization}
				state={{ loading: { isFetching: true } }}
			>
				<Grid.Table>
					<Grid.Header />
					<Grid.Body />
				</Grid.Table>
			</Grid>,
		)
		const overlays = screen.getAllByTestId('refetch-overlay')
		expect(overlays).toHaveLength(1)
		const overlay = overlays[0]
		expect(Boolean(overlay?.closest('[data-slot="table-scroll"]'))).toBe(inScrollport)
		expect(overlay?.closest('[data-slot="table-wrapper"]')).toBeInTheDocument()
	})

	it('keeps expansion, creation and footer present beside a single composed infinite loader', async () => {
		const loadMore = vi.fn()
		const { container } = render(
			<Fixture
				composed
				creating={{ mode: 'pin-row', onSave: () => {} }}
				expanding={{ component: () => <span>Expanded person</span> }}
				initialState={{ expanded: { '1': true } }}
				pagination={{ mode: 'infinite', trigger: 'manual', hasNextPage: true, onLoadMore: loadMore }}
			/>,
		)
		expect(container.querySelectorAll('[data-creating-row]')).toHaveLength(1)
		expect(screen.getByText('Expanded person')).toBeInTheDocument()
		expect(container.querySelector('tfoot')).toHaveTextContent('People')
		expect(container.querySelectorAll('[data-slot="load-more-row"]')).toHaveLength(1)
		await act(async () => {
			fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
			await Promise.resolve()
		})
		expect(loadMore).toHaveBeenCalledTimes(1)
	})

	it('keeps fallbacks, virtual positioning and the overlay with custom row roots', () => {
		const { container, rerender } = render(
			<Fixture
				composed
				data={[]}
				state={{ loading: { isPending: true } }}
			/>,
		)
		expect(screen.getAllByText('Loading…')).toHaveLength(5)
		expect(screen.queryByTestId('custom-row')).not.toBeInTheDocument()

		rerender(
			<Fixture
				composed
				data={[]}
				state={{ loading: { isPending: false } }}
			/>,
		)
		expect(container.querySelector('[data-slot="empty-state-cell"]')).toBeInTheDocument()
		rerender(
			<Fixture
				composed
				filtering
			/>,
		)
		const alice = screen.getByText('Alice')
		expect(alice.closest('tr')).toHaveAttribute('data-virtual', 'row')
		expect(alice.closest('tr')).toHaveStyle({ height: '40px' })
		expect(screen.getAllByTestId('custom-row')).toHaveLength(2)

		rerender(
			<Fixture
				composed
				filtering
				state={{ columnFilters: [{ id: 'name', value: 'missing' }] }}
			/>,
		)
		expect(container.querySelector('[data-slot="no-results-cell"]')).toBeInTheDocument()
		expect(screen.queryByTestId('custom-row')).not.toBeInTheDocument()

		rerender(
			<Fixture
				composed
				filtering
				state={{ columnFilters: [], loading: { isFetching: true } }}
			/>,
		)
		expect(screen.getAllByTestId('custom-row')).toHaveLength(2)
		expect(screen.getAllByTestId('refetch-overlay')).toHaveLength(1)
		const mountedAlice = screen.getByText('Alice')
		rerender(
			<Fixture
				composed
				filtering
				state={{ columnFilters: [], loading: { isFetching: false } }}
			/>,
		)
		expect(screen.getByText('Alice')).toBe(mountedAlice)
		expect(screen.queryByTestId('refetch-overlay')).not.toBeInTheDocument()
	})

	it('updates a retained overlay when filtering changes the row model during a fetch', () => {
		const content = <VirtualRefetchOverlay />
		function RetainedFixture({ filtered }: { filtered: boolean }) {
			return (
				<Grid
					features={TEST_FEATURES}
					data={DATA}
					columns={COLUMNS}
					filtering
					state={{ loading: { isFetching: true }, columnFilters: filtered ? [{ id: 'name', value: 'missing' }] : [] }}
				>
					{content}
				</Grid>
			)
		}
		const { rerender } = render(<RetainedFixture filtered={false} />)
		expect(screen.getByTestId('refetch-overlay')).toBeInTheDocument()
		rerender(<RetainedFixture filtered />)
		expect(screen.queryByTestId('refetch-overlay')).not.toBeInTheDocument()
		rerender(<RetainedFixture filtered={false} />)
		expect(screen.getByTestId('refetch-overlay')).toBeInTheDocument()
	})

	it('prioritizes initial loading over data and refetch, then restores virtual rows', () => {
		const { container, rerender } = render(<Fixture state={{ loading: { isPending: true, isFetching: true } }} />)
		expect(screen.getAllByText('Loading…')).toHaveLength(5)
		expect(container.querySelector('[data-row-id]')).toBeNull()
		expect(screen.queryByTestId('refetch-overlay')).not.toBeInTheDocument()
		rerender(<Fixture state={{ loading: { isPending: false, isFetching: false } }} />)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(container.querySelectorAll('[data-virtual="row"]')).toHaveLength(2)
	})

	it('keeps the existing rows mounted under one overlay outside the scrolling range', () => {
		const { rerender } = render(<Fixture state={{ loading: { isFetching: false } }} />)
		const alice = screen.getByText('Alice')
		rerender(<Fixture state={{ loading: { isFetching: true } }} />)
		expect(screen.getByText('Alice')).toBe(alice)
		const overlay = screen.getByTestId('refetch-overlay')
		expect(overlay.closest('[data-slot="table-scroll"]')).toBeNull()
		expect(overlay.closest('[data-slot="table-wrapper"]')).not.toBeNull()
		expect(screen.getAllByTestId('refetch-overlay')).toHaveLength(1)
		rerender(<Fixture state={{ loading: { isFetching: false } }} />)
		expect(screen.queryByTestId('refetch-overlay')).not.toBeInTheDocument()
		expect(screen.getByText('Alice')).toBe(alice)
	})

	it('shows empty data without an overlay even while fetching', () => {
		const { container } = render(
			<Fixture
				data={[]}
				state={{ loading: { isFetching: true } }}
			/>,
		)
		expect(container.querySelector('[data-slot="empty-state-cell"]')).not.toBeNull()
		expect(container.querySelector('[data-slot="no-results-cell"]')).toBeNull()
		expect(screen.queryByTestId('refetch-overlay')).not.toBeInTheDocument()
	})

	it('shows no-results after filtering and restores rows when the filter is cleared', () => {
		const { container, rerender } = render(
			<Fixture
				filtering
				state={{ columnFilters: [{ id: 'name', value: 'missing' }] }}
			/>,
		)
		expect(container.querySelector('[data-slot="no-results-cell"]')).not.toBeNull()
		expect(container.querySelector('[data-slot="empty-state-cell"]')).toBeNull()
		rerender(
			<Fixture
				filtering
				state={{ columnFilters: [] }}
			/>,
		)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(container.querySelector('[data-slot="no-results-cell"]')).toBeNull()
	})

	it.each(['loading', 'empty', 'noResults'] as const)('honors a custom %s fallback', (slot) => {
		render(
			<Fixture
				data={slot === 'empty' ? [] : DATA}
				filtering
				state={{
					loading: { isPending: slot === 'loading' },
					columnFilters: slot === 'noResults' ? [{ id: 'name', value: 'missing' }] : [],
				}}
				fallbacks={{ [slot]: { component: <p>Custom fallback</p> } }}
			/>,
		)
		expect(screen.getByText('Custom fallback')).toBeInTheDocument()
	})

	it('honors disabled fallbacks without leaving the virtualized body', () => {
		const { container, rerender } = render(
			<Fixture
				state={{ loading: { isPending: true } }}
				fallbacks={{ loading: false }}
			/>,
		)
		expect(screen.queryByText('Loading…')).not.toBeInTheDocument()
		expect(screen.getByText('Alice')).toBeInTheDocument()
		rerender(
			<Fixture
				data={[]}
				state={{ loading: { isPending: false } }}
				fallbacks={{ empty: false }}
			/>,
		)
		expect(container.querySelector('[data-slot="empty-state-cell"]')).toBeNull()
		expect(container.querySelector('[data-virtualized="true"][data-slot="tbody"]')).not.toBeNull()
		rerender(
			<Fixture
				filtering
				state={{ columnFilters: [{ id: 'name', value: 'missing' }] }}
				fallbacks={{ noResults: false }}
			/>,
		)
		expect(container.querySelector('[data-slot="no-results-cell"]')).toBeNull()
		expect(container.querySelector('[data-virtualized="true"][data-slot="tbody"]')).not.toBeNull()
	})
})
