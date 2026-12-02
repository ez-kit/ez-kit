import { createTable, createColumns } from '@ez-kit/data-grid-core'
import { act, fireEvent, renderHook, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { GridComponentsProvider } from '../components-context'
import { prepareDataGridTable } from '../prepare-table'
import { TEST_FEATURES, renderWithComponents } from '../test-utils'
import { ActionBarVariant } from '../types'
import { useDataGrid } from '../use-data-grid'

import { DataGrid } from './data-grid'

import type { DataTable, GridFeatures, ResizerProps } from '../types'
import type { ControlledTableState } from '../use-data-grid'
import type { DeletingConfig } from '@ez-kit/data-grid-core'

type User = {
	id: number
	name: string
	age: number
}

const RENDERED_NAME = 420
const RENDERED_AGE = 300

const USERS: User[] = [
	{ id: 1, name: 'Alice', age: 30 },
	{ id: 2, name: 'Bob', age: 25 },
]
const COLUMNS = createColumns<User>([
	{ accessorKey: 'name', header: 'Name' },
	{ accessorKey: 'age', header: 'Age' },
])

function makeTable(config?: Partial<Parameters<typeof createTable<GridFeatures, User>>[0]>) {
	const table = createTable<GridFeatures, User>({ features: TEST_FEATURES, data: USERS, columns: COLUMNS, ...config })
	return prepareDataGridTable(table)
}

describe('<DataGrid>', () => {
	it('renders table with rows', () => {
		const table = makeTable()
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getAllByRole('row')).toHaveLength(USERS.length + 1) // 1 header row + data rows
	})

	it('renders column headers', () => {
		const table = makeTable()
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getByText('Name')).toBeInTheDocument()
		expect(screen.getByText('Age')).toBeInTheDocument()
	})

	it('renders cell values', () => {
		const table = makeTable()
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(screen.getByText('Bob')).toBeInTheDocument()
	})

	it('renders selection checkboxes when selection is enabled', () => {
		const table = makeTable({ selection: true })
		renderWithComponents(<DataGrid table={table} />)
		// 1 header checkbox + 1 per data row
		expect(screen.getAllByRole('checkbox')).toHaveLength(USERS.length + 1)
	})

	it('renders select-all checkbox in header when selection is enabled', () => {
		const table = makeTable({ selection: true })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toBeInTheDocument()
	})

	it('header checkbox is unchecked and not indeterminate when no rows are selected', () => {
		const table = makeTable({ selection: true })
		renderWithComponents(<DataGrid table={table} />)
		const el = screen.getByRole('checkbox', { name: 'Select all rows' })
		if (!(el instanceof HTMLInputElement)) throw new Error('expected HTMLInputElement')
		expect(el.checked).toBe(false)
		expect(el.indeterminate).toBe(false)
	})

	it('header checkbox is indeterminate when some rows are selected', () => {
		const table = makeTable({ selection: true })
		const { rerender } = renderWithComponents(<DataGrid table={table} />)
		act(() => {
			table.setRowSelection({ 0: true })
		})
		rerender(<DataGrid table={table} />)
		const el = screen.getByRole('checkbox', { name: 'Select all rows' })
		if (!(el instanceof HTMLInputElement)) throw new Error('expected HTMLInputElement')
		expect(el.indeterminate).toBe(true)
		expect(el.checked).toBe(false)
	})

	it('header checkbox is checked when all rows are selected', () => {
		const table = makeTable({ selection: true })
		const { rerender } = renderWithComponents(<DataGrid table={table} />)
		act(() => {
			table.toggleAllRowsSelected(true)
		})
		rerender(<DataGrid table={table} />)
		const el = screen.getByRole('checkbox', { name: 'Select all rows' })
		if (!(el instanceof HTMLInputElement)) throw new Error('expected HTMLInputElement')
		expect(el.checked).toBe(true)
		expect(el.indeterminate).toBe(false)
	})

	it('clicking header checkbox selects all rows', async () => {
		const table = makeTable({ selection: true })
		const { rerender } = renderWithComponents(<DataGrid table={table} />)
		const headerCheckbox = screen.getByRole('checkbox', { name: 'Select all rows' })
		await userEvent.click(headerCheckbox)
		rerender(<DataGrid table={table} />)
		expect(table.getIsAllRowsSelected()).toBe(true)
	})

	it('clicking header checkbox when all rows selected deselects all', async () => {
		const table = makeTable({ selection: true })
		const { rerender } = renderWithComponents(<DataGrid table={table} />)
		act(() => {
			table.toggleAllRowsSelected(true)
		})
		rerender(<DataGrid table={table} />)
		const headerCheckbox = screen.getByRole('checkbox', { name: 'Select all rows' })
		await userEvent.click(headerCheckbox)
		rerender(<DataGrid table={table} />)
		expect(table.getIsAllRowsSelected()).toBe(false)
		expect(table.getIsSomeRowsSelected()).toBe(false)
	})

	it('renders "+ Add" button when creating is enabled', () => {
		const table = makeTable({ creating: { onSave: () => Promise.resolve() } })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getByText('+ Add')).toBeInTheDocument()
	})

	it('does not render "+ Add" button when creating.mode is "pin-row"', () => {
		const table = makeTable({ creating: { mode: 'pin-row', onSave: () => Promise.resolve() } })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.queryByText('+ Add')).toBeNull()
	})

	it('renders creating row without "+ Add" button when mode is "pin-row"', () => {
		const table = makeTable({ creating: { mode: 'pin-row', onSave: () => Promise.resolve() } })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.queryByText('+ Add')).toBeNull()
		// pin-row always renders creating row inputs
		expect(screen.getAllByRole('textbox').length).toBeGreaterThan(0)
	})

	it('shows creating row inputs when creating.start() is called', () => {
		const table = makeTable({ creating: { mode: 'row', onSave: () => Promise.resolve() } })
		const { rerender } = renderWithComponents(<DataGrid table={table} />)
		// Before creating.start() there should be no inputs
		expect(screen.queryAllByRole('textbox')).toHaveLength(0)
		act(() => {
			table.creating.start()
		})
		rerender(<DataGrid table={table} />)
		// After creating.start(), input cells should appear for each non-system column
		expect(screen.getAllByRole('textbox').length).toBeGreaterThan(0)
	})

	it('renders Edit button in row editing mode', () => {
		const table = makeTable({ editing: { mode: 'row', onSave: () => Promise.resolve() } })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getAllByText('Edit')).toHaveLength(USERS.length)
	})

	it('renders Delete button when deleting is enabled', () => {
		const table = makeTable({ deleting: { onDelete: vi.fn() } })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getAllByText('Delete')).toHaveLength(USERS.length)
	})

	it('calls onDelete when Delete is clicked', async () => {
		const onDelete = vi.fn()
		const table = makeTable({ deleting: { onDelete } })
		renderWithComponents(<DataGrid table={table} />)
		const deleteButtons = screen.getAllByText('Delete')
		if (!deleteButtons[0]) throw new Error('expected Delete button')
		await userEvent.click(deleteButtons[0])
		expect(onDelete).toHaveBeenCalledTimes(1)
	})

	it('renders compound children when provided', () => {
		const table = makeTable()
		renderWithComponents(
			<DataGrid table={table}>
				<span data-testid='custom-child'>custom</span>
			</DataGrid>,
		)
		expect(screen.getByTestId('custom-child')).toBeInTheDocument()
	})

	it('compound pattern renders sub-components correctly', () => {
		const table = makeTable({ pagination: true })
		renderWithComponents(
			<DataGrid table={table}>
				<DataGrid.Table />
				<DataGrid.Pagination />
			</DataGrid>,
		)
		expect(screen.getByRole('table')).toBeInTheDocument()
	})

	it('renders custom cell.component output', () => {
		const cols = createColumns<User>([
			{
				accessorKey: 'name',
				header: 'Name',
				cell: { component: ({ value }) => <span data-testid='custom-cell'>{value}</span> },
			},
			{ accessorKey: 'age', header: 'Age' },
		])
		const table = prepareDataGridTable(
			createTable<GridFeatures, User>({ features: TEST_FEATURES, data: USERS, columns: cols }),
		)
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.getAllByTestId('custom-cell')).toHaveLength(USERS.length)
	})

	it('renders boolean cell view supplied by the UI-kit registry', () => {
		type BoolRow = {
			id: number
			active: boolean
		}
		const boolCols = createColumns<BoolRow>([{ accessorKey: 'active', header: 'Active', cell: { type: 'boolean' } }])
		const boolData: BoolRow[] = [
			{ id: 1, active: true },
			{ id: 2, active: false },
		]
		const table = prepareDataGridTable(
			createTable<GridFeatures, BoolRow>({ features: TEST_FEATURES, data: boolData, columns: boolCols }),
		)
		renderWithComponents(
			<DataGrid
				table={table}
				cellTypes={{
					boolean: { view: ({ value }) => <>{value ? '✓' : '✗'}</> },
				}}
			/>,
		)
		expect(screen.getByText('✓')).toBeInTheDocument()
		expect(screen.getByText('✗')).toBeInTheDocument()
	})

	it('uses registry view component for custom cell type', () => {
		const cols = createColumns<User, { money: Record<never, never> }>([
			{ accessorKey: 'age', header: 'Age', cell: { type: 'money' } },
		])
		const table = prepareDataGridTable(
			createTable<GridFeatures, User>({ features: TEST_FEATURES, data: USERS, columns: cols }),
		)
		renderWithComponents(
			<DataGrid
				table={table}
				cellTypes={{
					money: {
						view: ({ value }) => <span data-testid='money-cell'>€{String(value)}</span>,
					},
				}}
			/>,
		)
		expect(screen.getAllByTestId('money-cell')).toHaveLength(USERS.length)
	})

	it('does not auto-mount PageSizer when pagination.items is not set', () => {
		const table = makeTable({ pagination: { pageSize: 5 } })
		renderWithComponents(<DataGrid table={table} />)
		expect(screen.queryByRole('combobox')).toBeNull()
	})

	it('renders a hand-placed PageSizer with the pagination.items values', () => {
		// The size list is data and is resolved whenever page-based pagination is on; where the
		// control goes is the layout's to say, so this one is placed by hand.
		const table = makeTable({ pagination: { pageSize: 5 } })
		table.grid.pagination.items = [5, 10, 25]
		renderWithComponents(
			<DataGrid table={table}>
				<DataGrid.PageSizer />
			</DataGrid>,
		)
		const select = screen.getByRole('combobox')
		expect(select).toHaveValue('5')
		expect(screen.getByRole('option', { name: '10' })).toBeInTheDocument()
		expect(screen.getByRole('option', { name: '25' })).toBeInTheDocument()
	})

	describe('column sizing / resizing', () => {
		/**
		 * A resizable grid whose two columns fill it: `name` renders at 420px and `age` at 300px,
		 * both wider than the 150px they start at. Returns the `name` resize handle.
		 */
		function renderFillingGrid() {
			const table = makeTable({ resizing: true })
			renderWithComponents(<DataGrid table={table} />)
			for (const [id, width] of [
				['name', RENDERED_NAME],
				['age', RENDERED_AGE],
			] as const) {
				const th = document.querySelector(`th[data-column-id="${id}"]`)
				if (!(th instanceof HTMLElement)) throw new Error(`expected the ${id} header`)
				vi.spyOn(th, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ width }))
			}
			const resizer = document.querySelector('th[data-column-id="name"] [data-slot="column-resizer"]')
			if (!(resizer instanceof HTMLElement)) throw new Error('expected the name resizer')
			return { table, resizer }
		}

		it('does not render column-resizer when resizing is not set', () => {
			const table = makeTable()
			renderWithComponents(<DataGrid table={table} />)
			expect(document.querySelectorAll('[data-slot="column-resizer"]')).toHaveLength(0)
		})

		it('renders column-resizer handles when resizing is enabled', () => {
			const table = makeTable({ resizing: true })
			renderWithComponents(<DataGrid table={table} />)
			expect(document.querySelectorAll('[data-slot="column-resizer"]').length).toBeGreaterThan(0)
		})

		it('does not render column-resizer for column with resizing: false', () => {
			const cols = createColumns<User>([
				{ accessorKey: 'name', header: 'Name', resizing: false },
				{ accessorKey: 'age', header: 'Age' },
			])
			const table = prepareDataGridTable(
				createTable<GridFeatures, User>({ features: TEST_FEATURES, data: USERS, columns: cols, resizing: true }),
			)
			renderWithComponents(<DataGrid table={table} />)
			// only 'age' column should have a resizer (name has resizing: false)
			expect(document.querySelectorAll('[data-slot="column-resizer"]')).toHaveLength(1)
		})

		it('does not render column-resizer on a system column', () => {
			const table = makeTable({ resizing: true, expanding: true, deleting: { onDelete: () => {} } })
			renderWithComponents(<DataGrid table={table} />)
			for (const id of ['__expand__', '__actions__']) {
				expect(document.querySelector(`th[data-column-id="${id}"]`)).not.toBeNull()
				expect(document.querySelector(`th[data-column-id="${id}"] [data-slot="column-resizer"]`)).toBeNull()
			}
			expect(document.querySelector('th[data-column-id="name"] [data-slot="column-resizer"]')).not.toBeNull()
		})

		it('sets CSS variables on <table> when resizing is enabled', () => {
			const table = makeTable({ resizing: true })
			renderWithComponents(<DataGrid table={table} />)
			const tableEl = document.querySelector('table')
			const style = tableEl?.getAttribute('style') ?? ''
			expect(style).toContain('--header-name-size')
			expect(style).toContain('--col-name-size')
		})

		it('renders custom Resizer injected via GridComponentsProvider', () => {
			const CustomResizer = ({ isResizing }: ResizerProps) => (
				<div
					data-testid='custom-resizer'
					data-is-resizing={String(isResizing)}
				/>
			)
			const table = makeTable({ resizing: true })
			renderWithComponents(
				<GridComponentsProvider components={{ resizing: { Resizer: CustomResizer } }}>
					<DataGrid table={table} />
				</GridComponentsProvider>,
			)
			expect(screen.getAllByTestId('custom-resizer').length).toBeGreaterThan(0)
		})

		it('passes isResizing=false to Resizer when not actively dragging', () => {
			const CustomResizer = ({ isResizing }: ResizerProps) => (
				<div
					data-testid='custom-resizer'
					data-is-resizing={String(isResizing)}
				/>
			)
			const table = makeTable({ resizing: true })
			renderWithComponents(
				<GridComponentsProvider components={{ resizing: { Resizer: CustomResizer } }}>
					<DataGrid table={table} />
				</GridComponentsProvider>,
			)
			const resizers = screen.getAllByTestId('custom-resizer')
			expect(resizers[0]).toHaveAttribute('data-is-resizing', 'false')
		})

		// A filling column renders wider than its starting width. TanStack starts a drag from the
		// width in state, so without this the column would snap back to it on the first move. Every
		// other filling column is fixed where it stands too, so the drag moves one column only —
		// otherwise the width it gives up would flow into its neighbours.
		it('starts a drag from the rendered width and fixes the other filling columns there', () => {
			const { table, resizer } = renderFillingGrid()

			act(() => {
				fireEvent.mouseDown(resizer, { clientX: 0 })
			})
			act(() => {
				fireEvent.mouseMove(document, { clientX: 10 })
				fireEvent.mouseUp(document, { clientX: 10 })
			})

			expect(table.store.state.columnSizing).toEqual({ name: RENDERED_NAME + 10, age: RENDERED_AGE })
		})

		// Pressing the handle measures the column so a drag can start from it. A press that never
		// moves is not a resize, and must not leave the column fixed at that measurement.
		it('leaves a filling column filling after a press on its handle that never drags', () => {
			const { table, resizer } = renderFillingGrid()

			act(() => {
				fireEvent.mouseDown(resizer, { clientX: 0 })
			})
			act(() => {
				fireEvent.mouseUp(document, { clientX: 0 })
			})

			expect(table.store.state.columnSizing).toEqual({})
		})

		it('does not resize, or fix the column, on a secondary-button press', () => {
			const { table, resizer } = renderFillingGrid()

			act(() => {
				fireEvent.mouseDown(resizer, { button: 2, clientX: 0 })
			})
			act(() => {
				fireEvent.mouseMove(document, { clientX: 10 })
				fireEvent.mouseUp(document, { clientX: 10 })
			})

			expect(table.store.state.columnSizing).toEqual({})
		})

		it('always sets CSS size variables and grid-template-columns on <table>', () => {
			const table = makeTable()
			renderWithComponents(<DataGrid table={table} />)
			const tableEl = document.querySelector('table')
			const style = tableEl?.getAttribute('style') ?? ''
			expect(style).toContain('--header-name-size')
			expect(style).toContain('--col-name-size')
			expect(style).toContain('--grid-template-columns')
		})
	})

	describe('action bar layout', () => {
		// Both <Toolbar> and <ActionBar> share role="toolbar"; the bar additionally carries
		// data-slot="action-bar", so we compare DOM order between the bar (by data-slot) and
		// the *other* role="toolbar" element (the real Toolbar).
		function getBarAndToolbar(): { actionBar: HTMLElement; toolbar: HTMLElement } {
			const actionBar = document.querySelector('[data-slot="action-bar"]')
			if (!(actionBar instanceof HTMLElement)) throw new Error('expected [data-slot="action-bar"]')
			const toolbars = Array.from(document.querySelectorAll('[role="toolbar"]'))
			const toolbar = toolbars.find((el) => el.getAttribute('data-slot') !== 'action-bar')
			if (!(toolbar instanceof HTMLElement)) throw new Error('expected the non-action-bar [role="toolbar"]')
			return { actionBar, toolbar }
		}

		function renderWithVariant(variant: ActionBarVariant) {
			// Toolbar renders null without content — enable `creating` to give it the "+ Add" trigger.
			const table = makeTable({
				selection: true,
				creating: { onSave: () => Promise.resolve() },
				pagination: true,
			})
			table.grid.selection.bar = { variant }
			table.setRowSelection({ '1': true })
			renderWithComponents(<DataGrid table={table} />)
			return getBarAndToolbar()
		}

		/**
		 * The bound preset puts the bar after the toolbar under **both** variants: an `inline` bar
		 * between the toolbar and the table, a `floating` one last. Where exactly is pinned in
		 * `presets.test.tsx`; this case checks that the kit-bound grid renders the bar in the variant
		 * asked for, after the toolbar.
		 */
		it.each([ActionBarVariant.Inline, ActionBarVariant.Floating])(
			'renders the %s ActionBar after the Toolbar, as the bound layout writes it',
			(variant) => {
				const { actionBar, toolbar } = renderWithVariant(variant)

				expect(actionBar).toHaveAttribute('data-variant', variant)
				expect(toolbar.compareDocumentPosition(actionBar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			},
		)
	})

	it('registry creating falls back to edit component when creating not provided', () => {
		const editFn = vi.fn(() => <input data-testid='registry-edit' />)
		const cols = createColumns<User, { 'custom-type': Record<never, never> }>([
			{ accessorKey: 'name', header: 'Name', cell: { type: 'custom-type' } },
			{ accessorKey: 'age', header: 'Age' },
		])
		const table = prepareDataGridTable(
			createTable<GridFeatures, User>({
				features: TEST_FEATURES,
				data: USERS,
				columns: cols,
				creating: { mode: 'row', onSave: () => Promise.resolve() },
			}),
		)
		const { rerender } = renderWithComponents(
			<DataGrid
				table={table}
				cellTypes={{ 'custom-type': { editing: editFn } }}
			/>,
		)
		act(() => {
			table.creating.start()
		})
		rerender(
			<DataGrid
				table={table}
				cellTypes={{ 'custom-type': { editing: editFn } }}
			/>,
		)
		expect(screen.getAllByTestId('registry-edit').length).toBeGreaterThan(0)
	})
})

describe('<DataGrid> bulk delete confirmation', () => {
	function makeBulkTable(bulk: NonNullable<DeletingConfig<User>['bulk']>, onDelete = vi.fn()) {
		const table = makeTable({ selection: true, deleting: { onDelete: () => {}, bulk } })
		table.grid.selection.bar = { variant: ActionBarVariant.Floating }
		return { table, onDelete }
	}

	function getDialog(): HTMLElement {
		const dialog = document.querySelector('dialog')
		if (!(dialog instanceof HTMLElement)) throw new Error('expected an open ConfirmDialog <dialog>')
		return dialog
	}

	// Scoped to the selection bar: `deleting` also injects the per-row actions column, whose
	// every row carries its own Delete button.
	function bulkDeleteButton(): HTMLElement {
		return within(screen.getByRole('toolbar')).getByRole('button', { name: /delete/i })
	}

	it('runs the bulk handler instantly when confirmation is not set (no dialog)', async () => {
		const user = userEvent.setup()
		const onDelete = vi.fn()
		const { table } = makeBulkTable({ onDelete })
		table.setRowSelection({ '1': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		expect(onDelete).toHaveBeenCalledOnce()
		expect(document.querySelector('dialog')).toBeNull()
	})

	it('invokes the explicit bulk handler once without calling single deletion', async () => {
		const user = userEvent.setup()
		const onDelete = vi.fn()
		const bulkDelete = vi.fn()
		const table = makeTable({ selection: true, deleting: { onDelete, bulk: { onDelete: bulkDelete } } })
		table.grid.selection.bar = { variant: ActionBarVariant.Floating }
		table.setRowSelection({ '1': true, '2': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		expect(bulkDelete).toHaveBeenCalledTimes(1)
		expect(onDelete).not.toHaveBeenCalled()
	})

	it('opens the ConfirmDialog and defers the delete when confirmation is set', async () => {
		const user = userEvent.setup()
		const onDelete = vi.fn()
		const { table } = makeBulkTable({ onDelete, confirmation: true })
		table.setRowSelection({ '1': true, '2': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		expect(onDelete).not.toHaveBeenCalled()
		expect(table.store.state.deleting.pendingBulk).toBe(true)
		// Count-aware default description for the two selected rows.
		expect(screen.getByText(/delete 2 rows/i)).toBeInTheDocument()
	})

	it('runs the handler with the selected rows and clears the pending flag on confirm', async () => {
		const user = userEvent.setup()
		const onDelete = vi.fn()
		const { table } = makeBulkTable({ onDelete, confirmation: true })
		table.setRowSelection({ '1': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		await user.click(within(getDialog()).getByRole('button', { name: /confirm/i }))

		expect(onDelete).toHaveBeenCalledOnce()
		// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
		const args = onDelete.mock.calls.at(0)?.at(0)
		expect((args as { rows: unknown[] }).rows).toHaveLength(1)
		expect((args as { rowIds: string[] }).rowIds).toEqual(['1'])
		expect(table.store.state.deleting.pendingBulk).toBe(false)
		expect(document.querySelector('dialog')).toBeNull()
	})

	it('leaves data intact and clears pending on cancel', async () => {
		const user = userEvent.setup()
		const onDelete = vi.fn()
		const { table } = makeBulkTable({ onDelete, confirmation: true })
		table.setRowSelection({ '1': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		await user.click(within(getDialog()).getByRole('button', { name: /cancel/i }))

		expect(onDelete).not.toHaveBeenCalled()
		expect(table.store.state.deleting.pendingBulk).toBe(false)
		expect(document.querySelector('dialog')).toBeNull()
	})

	it('uses a custom confirmation title when provided', async () => {
		const user = userEvent.setup()
		const { table } = makeBulkTable({ onDelete: vi.fn(), confirmation: { title: 'Remove these?' } })
		table.setRowSelection({ '1': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		expect(screen.getByText('Remove these?')).toBeInTheDocument()
	})

	it('shows the count of staged IDs when selected rows are off page', async () => {
		const user = userEvent.setup()
		const onDelete = vi.fn()
		const { table } = makeBulkTable({ onDelete, confirmation: true })
		table.setData([])
		table.setRowSelection({ '1': true, '2': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		expect(screen.getByText(/Delete 2 rows\?/)).toBeInTheDocument()
		act(() => {
			table.setRowSelection({ '2': true })
		})
		expect(screen.getByText(/Delete 2 rows\?/)).toBeInTheDocument()
		await act(() => table.deleting.bulk.confirm())
		expect(onDelete).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ rowIds: ['1', '2'] }))
	})

	it('retains originals between controlled page updates and accepts supplied originals', () => {
		const { result, rerender } = renderHook(
			({ data, state }: { data: User[]; state: ControlledTableState<GridFeatures> }) =>
				useDataGrid({
					features: TEST_FEATURES,
					data,
					columns: COLUMNS,
					selection: { keepRows: true },
					state,
				}),
			{
				initialProps: {
					data: USERS.slice(0, 1),
					state: { rowSelection: { '1': true } },
				},
			},
		)
		const supplied = { id: 3, name: 'Charlie', age: 30 }
		expect(result.current.store.state.rowSelectionData).toEqual({ '1': USERS[0] })
		rerender({
			data: USERS.slice(1),
			state: { rowSelection: { '1': true, '2': true, '3': true }, rowSelectionData: { '3': supplied } },
		})
		expect(result.current.store.state.rowSelectionData).toEqual({ '1': USERS[0], '2': USERS[1], '3': supplied })
		rerender({ data: [], state: { rowSelection: { '3': true } } })
		expect(result.current.store.state.rowSelectionData).toEqual({ '3': supplied })
	})

	it('hands the whole selection to a description function', async () => {
		const user = userEvent.setup()
		const { table } = makeBulkTable({
			onDelete: vi.fn(),
			confirmation: { description: (rows) => `Removing ${String(rows.length)} of them` },
		})
		table.setRowSelection({ '1': true, '2': true })
		renderWithComponents(<DataGrid table={table} />)

		await user.click(bulkDeleteButton())
		expect(screen.getByText('Removing 2 of them')).toBeInTheDocument()
	})
})

describe('<DataGrid> uncontrolled (no useDataGrid)', () => {
	it('renders rows from data/columns props directly', () => {
		renderWithComponents(
			<DataGrid
				features={TEST_FEATURES}
				data={USERS}
				columns={COLUMNS}
			/>,
		)
		expect(screen.getAllByRole('row')).toHaveLength(USERS.length + 1) // header + data rows
	})

	it('renders cell values without an explicit table', () => {
		renderWithComponents(
			<DataGrid
				features={TEST_FEATURES}
				data={USERS}
				columns={COLUMNS}
			/>,
		)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(screen.getByText('Bob')).toBeInTheDocument()
	})

	it('honors feature config passed inline (selection)', () => {
		renderWithComponents(
			<DataGrid
				features={TEST_FEATURES}
				data={USERS}
				columns={COLUMNS}
				selection
			/>,
		)
		// 1 header checkbox + 1 per data row
		expect(screen.getAllByRole('checkbox')).toHaveLength(USERS.length + 1)
	})

	it('supports the compound API without a table prop', () => {
		renderWithComponents(
			<DataGrid
				features={TEST_FEATURES}
				data={USERS}
				columns={COLUMNS}
			>
				<DataGrid.Table />
			</DataGrid>,
		)
		expect(screen.getByText('Alice')).toBeInTheDocument()
		expect(screen.getByText('Bob')).toBeInTheDocument()
	})

	it('warns when a mounted grid switches between controlled and uncontrolled', () => {
		const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
		try {
			const table = makeTable()
			const { rerender } = renderWithComponents(<DataGrid table={table} />)
			expect(warn).not.toHaveBeenCalled()
			rerender(
				<DataGrid
					features={TEST_FEATURES}
					data={USERS}
					columns={COLUMNS}
				/>,
			)
			expect(warn).toHaveBeenCalledWith(expect.stringContaining('switched from'))
		} finally {
			warn.mockRestore()
		}
	})
})

describe('<DataGrid> unprepared table', () => {
	it('names the problem instead of crashing on a missing resolved-options object', () => {
		// `prepareDataGridTable` is what seeds `table.grid`; skipping it used to be impossible
		// because the prop demanded a wrapper type only `useDataGrid` could build.
		// The assertion form is the point of the test: an unprepared table is precisely what the
		// prop's type now rejects, and the runtime guard is what has to catch a consumer who gets
		// past it — through a cast of their own, or from untyped JavaScript.
		const raw = createTable<GridFeatures, User>({
			features: TEST_FEATURES,
			data: USERS,
			columns: COLUMNS,
		}) as unknown as DataTable<GridFeatures, User>
		const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

		expect(() => renderWithComponents(<DataGrid table={raw} />)).toThrow(/has not been prepared/)

		spy.mockRestore()
	})
})
