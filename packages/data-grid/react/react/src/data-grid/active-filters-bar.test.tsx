import { OperatorInput, createTable, createColumns, resolveMessages } from '@ez-kit/data-grid-core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { GridComponentsProvider } from '../components-context'
import { prepareDataGridTable } from '../prepare-table'
import { TEST_FEATURES, TEST_OPERATORS, testComponents } from '../test-utils'

import { ActiveFiltersBar } from './active-filters-bar'
import { TableProvider } from './table-context'

import type { DataTable, GridFeatures } from '../types'
import type { FilterOperatorDef } from '@ez-kit/data-grid-core'
import type { ReactNode } from 'react'

type User = {
	id: number
	name: string
	age: number
}

const USERS: User[] = [
	{ id: 1, name: 'Alice', age: 30 },
	{ id: 2, name: 'Bob', age: 40 },
]

const COLUMNS = createColumns<User>([
	{ accessorKey: 'name', header: 'Name', filtering: { operators: true } },
	{ accessorKey: 'age', header: 'Age', cell: { type: 'number' }, filtering: { operators: true } },
])

function makeTable(config?: Partial<Parameters<typeof createTable<GridFeatures, User>>[0]>) {
	const table = createTable<GridFeatures, User>({
		features: TEST_FEATURES,
		operators: TEST_OPERATORS,
		data: USERS,
		columns: COLUMNS,
		filtering: true,
		globalFiltering: true,
		...config,
	})
	return prepareDataGridTable(table)
}

function Wrapper({ table, children }: { table: DataTable<GridFeatures, User>; children: ReactNode }) {
	return (
		<GridComponentsProvider components={testComponents}>
			<TableProvider table={table}>{children}</TableProvider>
		</GridComponentsProvider>
	)
}

describe('<ActiveFiltersBar>', () => {
	it('renders nothing when no filter is active', () => {
		const table = makeTable()
		const { container } = render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(container.firstChild).toBeNull()
	})

	it('renders a chip per column filter with header label', () => {
		const table = makeTable()
		table.setColumnFilters([{ id: 'name', value: { operator: 'contains', value: 'ali' } }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(screen.getByRole('button', { name: /remove name filter/i })).toBeInTheDocument()
		expect(screen.getByText('Name')).toBeInTheDocument()
		// `contains` label is `Contains`; chip shows "Contains ali"
		expect(screen.getByText('Contains ali')).toBeInTheDocument()
	})

	it('renders a chip for the global filter when set', () => {
		const table = makeTable()
		table.setGlobalFilter('al')

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(screen.getByText('Search')).toBeInTheDocument()
		expect(screen.getByText('al')).toBeInTheDocument()
		expect(screen.getByRole('button', { name: /remove search filter/i })).toBeInTheDocument()
	})

	it('clicking remove clears the matching column filter only', async () => {
		const user = userEvent.setup()
		const table = makeTable()
		table.setColumnFilters([
			{ id: 'name', value: { operator: 'contains', value: 'ali' } },
			{ id: 'age', value: { operator: 'equals', value: 30 } },
		])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		await user.click(screen.getByRole('button', { name: /remove name filter/i }))
		expect(table.store.state.columnFilters).toEqual([{ id: 'age', value: { operator: 'equals', value: 30 } }])
	})

	it('clicking remove on the global chip clears state.globalFilter', async () => {
		const user = userEvent.setup()
		const table = makeTable()
		table.setGlobalFilter('al')

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		await user.click(screen.getByRole('button', { name: /remove search filter/i }))
		expect(table.store.state.globalFilter).toBeUndefined()
	})

	it('formats StructuredFilterValue with operator label and value', () => {
		const table = makeTable()
		table.setColumnFilters([{ id: 'name', value: { operator: 'equals', value: 'Alice' } }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		// `equals` label is `Equals`
		expect(screen.getByText('Equals Alice')).toBeInTheDocument()
	})

	it('labels an operator by its own definition over the dictionary', () => {
		const contains: FilterOperatorDef = {
			id: 'contains',
			label: 'Похоже на',
			input: OperatorInput.Single,
			filterFn: () => true,
		}
		const table = makeTable({ operators: { byType: { text: [contains] } } })
		table.grid.messages = resolveMessages({ operators: { common: { contains: 'Содержит' } } })
		table.setColumnFilters([{ id: 'name', value: { operator: 'contains', value: 'ali' } }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(screen.getByText('Похоже на ali')).toBeInTheDocument()
	})

	it('labels a ready-made operator from the grid’s dictionary', () => {
		const table = makeTable()
		table.grid.messages = resolveMessages({ operators: { common: { contains: 'Содержит' } } })
		table.setColumnFilters([{ id: 'name', value: { operator: 'contains', value: 'ali' } }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(screen.getByText('Содержит ali')).toBeInTheDocument()
	})

	it('shows the raw id of an operator the column does not offer', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined)
		// Restored, as from a link — an entry `setColumnFilters` would auto-remove for naming no operator.
		const table = makeTable({
			initialState: { columnFilters: [{ id: 'age', value: { operator: 'notBetween', value: { from: 1, to: 2 } } }] },
		})

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(screen.getByText(/^notBetween/)).toBeInTheDocument()
	})

	it('formats between operator with BetweenValue as "Between from – to"', () => {
		const table = makeTable()
		table.setColumnFilters([{ id: 'age', value: { operator: 'between', value: { from: 20, to: 40 } } }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		// `between` label is `Between`
		expect(screen.getByText('Between 20 – 40')).toBeInTheDocument()
	})

	it('renders an operator-only chip for an operator that takes no value (isEmpty)', () => {
		const table = makeTable()
		table.setColumnFilters([{ id: 'name', value: { operator: 'isEmpty' } }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		// `isEmpty` label is `Is empty` and value is suppressed
		expect(screen.getByText('Is empty')).toBeInTheDocument()
	})

	// The attribute is what both kits' stylesheets rule on, and it is the strip's only remaining
	// tie to the removed `filtering.chips` option: the prop replaced it outright.
	it('emits data-chip-position from the position prop', () => {
		const table = makeTable()
		table.setGlobalFilter('al')

		const { container } = render(
			<Wrapper table={table}>
				<ActiveFiltersBar position='below' />
			</Wrapper>,
		)
		const bar = container.querySelector('[data-slot="active-filters-bar"]')
		expect(bar).not.toBeNull()
		expect(bar?.getAttribute('data-chip-position')).toBe('below')
	})

	it("defaults the position to 'above' when the prop names none", () => {
		const table = makeTable()
		table.setGlobalFilter('al')

		const { container } = render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(container.querySelector('[data-slot="active-filters-bar"]')?.getAttribute('data-chip-position')).toBe(
			'above',
		)
	})
})

describe('<ActiveFiltersBar> — manual filtering', () => {
	it('skips restored filter entries without a column', () => {
		const table = makeTable({
			filtering: { manual: true },
			initialState: { columnFilters: [{ id: 'warehouse', value: 'msk' }] },
		})

		const { container } = render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)

		expect(container).toBeEmptyDOMElement()
	})

	it('shows a chip for a hidden column and reports its removal', async () => {
		const user = userEvent.setup()
		const onChange = vi.fn()
		const table = makeTable({
			columns: [
				...COLUMNS,
				...createColumns<User>([
					{
						id: 'warehouse',
						accessorFn: () => 'msk',
						header: 'Warehouse',
						filtering: { operators: true },
						visibility: { initialHidden: true },
					},
				]),
			],
			visibility: true,
			filtering: { manual: true, onChange },
			initialState: {
				columnFilters: [
					{ id: 'name', value: { operator: 'contains', value: 'ali' } },
					{ id: 'warehouse', value: { operator: 'contains', value: 'msk' } },
				],
			},
		})

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)
		expect(table.getColumn('warehouse')?.getIsVisible()).toBe(false)
		expect(screen.getByText('Contains msk')).toBeInTheDocument()
		await user.click(screen.getByRole('button', { name: /remove warehouse filter/i }))

		expect(table.store.state.columnFilters).toEqual([{ id: 'name', value: { operator: 'contains', value: 'ali' } }])
		expect(onChange).toHaveBeenLastCalledWith([{ id: 'name', value: { operator: 'contains', value: 'ali' } }])
	})
})

describe('<ActiveFiltersBar> — columns the filter surfaces do not offer', () => {
	it('keeps the chip of a seeded filter on a column with `filtering: false`', () => {
		const table = makeTable({
			columns: createColumns<User>([
				{ accessorKey: 'name', header: 'Name', filtering: false },
				{ accessorKey: 'age', header: 'Age', cell: { type: 'number' } },
			]),
		})
		table.setColumnFilters([{ id: 'name', value: 'ali' }])

		render(
			<Wrapper table={table}>
				<ActiveFiltersBar />
			</Wrapper>,
		)

		expect(screen.getByRole('button', { name: /remove name filter/i })).toBeInTheDocument()
		expect(screen.getByText('ali')).toBeInTheDocument()
	})
})
