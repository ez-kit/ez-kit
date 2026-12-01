import { createDataGrid, DataGridOptionsProvider, useGridOptions, useDataGridState } from '@ez-kit/data-grid-react'
import { allDataGridFeatures } from '@ez-kit/data-grid-react/features/all'
import { allComponents as shadcnComponents, cellTypes as shadcnCells } from '@ez-kit/data-grid-shadcn'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { version } from 'react'
import { expect, expectTypeOf, it, vi } from 'vitest'

import { createGridSourceFactory } from './testing/factory.fixture'
import { fixtureSource } from './testing/grid-source.fixture'

import { createDataGridSource, useGridQuery, withQuery } from './index'

type User = { id: string; name: string }
const sourceFactory = createGridSourceFactory({
	list: { prepareArgs: (params) => params, getRows: (rows: User[]) => rows },
})
const kits = {
	shadcn: withQuery(
		createDataGrid({ components: shadcnComponents, cellTypes: shadcnCells, features: allDataGridFeatures }),
	),
}

it('exposes the native collection result to retained children and can refetch a disabled read', async () => {
	const client = new QueryClient()
	let resolveRead!: (rows: User[]) => void
	const pendingRead = new Promise<User[]>((resolve) => {
		resolveRead = resolve
	})
	const fetcher = vi.fn(() => pendingRead)
	const source = createDataGridSource({
		key: ['manual-refresh'],
		read: { prepareArgs: () => undefined, fetcher, getItems: (rows) => rows, getTotal: (rows) => rows.length },
		delete: { prepareArgs: ({ row }) => row.id, fetcher: (id: string) => Promise.resolve(id) },
	})
	function RefreshButton() {
		const collection = useGridQuery<typeof source>()
		const { query } = collection
		if (collection.mode === 'pages') expectTypeOf(collection.query.data).toEqualTypeOf<User[] | undefined>()
		expectTypeOf(collection.delete.data).toEqualTypeOf<string | undefined>()
		return (
			<button
				type='button'
				disabled={query.isFetching}
				onClick={() => void query.refetch()}
			>
				{collection.mode} {collection.items[0]?.name ?? 'Refresh'} {String(collection.total ?? '-')}
			</button>
		)
	}
	const retained = <RefreshButton />
	const view = render(
		<QueryClientProvider client={client}>
			<kits.shadcn.DataGrid
				dataSource={source}
				columns={[{ accessorKey: 'name' }]}
				queryOptions={{ enabled: false }}
			>
				{retained}
			</kits.shadcn.DataGrid>
		</QueryClientProvider>,
	)

	expect(fetcher).not.toHaveBeenCalled()
	const button = screen.getByRole('button', { name: 'pages Refresh -' })
	fireEvent.click(button)
	await waitFor(() => {
		expect(button).toBeDisabled()
	})
	expect(fetcher).toHaveBeenCalledOnce()
	resolveRead([{ id: '1', name: 'Ada' }])
	expect(await screen.findByRole('button', { name: 'pages Ada 1' })).toBeEnabled()
	expect(
		client
			.getQueryCache()
			.findAll({ queryKey: ['manual-refresh'] })[0]
			?.getObserversCount(),
	).toBe(1)
	view.unmount()
	client.clear()
})

for (const name of ['shadcn', 'heroui'] as const) {
	// HeroUI declares React >=19; shadcn and the connector also support React 18.
	it.skipIf(name === 'heroui' && version.startsWith('18.'))(
		`${name}: inline and explicit table paths retain children and share one cache binding`,
		async () => {
			const hero = name === 'heroui' ? await import('@ez-kit/data-grid-heroui') : undefined
			const kit = hero
				? withQuery(
						createDataGrid({
							components: hero.allComponents,
							cellTypes: hero.cellTypes,
							features: allDataGridFeatures,
						}),
					)
				: kits.shadcn
			const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
			const fetcher = vi.fn(() => Promise.resolve([{ id: '1', name: 'Ada' }]))
			const source = sourceFactory({ key: [name, 'users'], getAll: fetcher })
			const columns = kit.createColumns<User>([{ accessorKey: 'name', cell: { type: 'text' } }])
			const retained = <kit.DataGrid.Table />
			const ui = render(
				<QueryClientProvider client={client}>
					<kit.DataGrid
						dataSource={fixtureSource(source)}
						columns={columns}
					>
						{retained}
					</kit.DataGrid>
				</QueryClientProvider>,
			)
			await screen.findByText('Ada')
			// Resolve the actual key from the single active list (page defaults belong to the grid).
			const query = client
				.getQueryCache()
				.getAll()
				.find((query) => query.getObserversCount() > 0 && query.queryKey[1] === 'users')
			if (!query) throw new Error('Missing active list')
			act(() => {
				client.setQueryData(query.queryKey, [{ id: '1', name: 'Grace' }])
			})
			await screen.findByText('Grace')
			expect(fetcher).toHaveBeenCalledTimes(1)
			ui.unmount()
			function Explicit() {
				const table = kit.useDataGrid({ dataSource: fixtureSource(source), columns })
				return <kit.DataGrid table={table}>{retained}</kit.DataGrid>
			}
			const explicit = render(
				<QueryClientProvider client={client}>
					<Explicit />
				</QueryClientProvider>,
			)
			await screen.findByText('Grace')
			expect(fetcher).toHaveBeenCalledTimes(1)
			expect(query.getObserversCount()).toBe(1)
			explicit.unmount()
			client.clear()
		},
	)
	it.skipIf(name === 'heroui' && version.startsWith('18.'))(
		`${name}: selection bar calls deleteMany once with original entities`,
		async () => {
			const hero = name === 'heroui' ? await import('@ez-kit/data-grid-heroui') : undefined
			const kit = hero
				? withQuery(
						createDataGrid({
							components: hero.allComponents,
							cellTypes: hero.cellTypes,
							features: allDataGridFeatures,
						}),
					)
				: kits.shadcn
			const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
			const rows = [
				{ id: 'api-1', name: 'Ada' },
				{ id: 'api-2', name: 'Grace' },
			]
			const single = vi.fn((_id: string) => Promise.resolve())
			const many = vi.fn((_rows: User[]) => Promise.resolve())
			const source = sourceFactory({
				key: [name, 'bulk-users'],
				getAll: () => Promise.resolve(rows),
				delete: { fetcher: single, prepareArgs: ({ row }) => row.id },
				deleteMany: { fetcher: many, prepareArgs: ({ rows }) => rows },
			})
			const ui = render(
				<QueryClientProvider client={client}>
					<kit.DataGrid
						dataSource={fixtureSource(source)}
						columns={[{ accessorKey: 'name' }]}
						getRowId={(row) => `table-${row.id}`}
						selection
						deleting={{ bulk: true }}
						initialState={{ rowSelection: { 'table-api-1': true, 'table-api-2': true } }}
					>
						<kit.DataGrid.Table />
						<kit.DataGrid.ActionBar />
					</kit.DataGrid>
				</QueryClientProvider>,
			)
			await screen.findByText('Ada')
			fireEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: /delete/i }))
			await waitFor(() => {
				expect(many).toHaveBeenCalledTimes(1)
			})
			expect(many.mock.calls[0]?.[0]).toEqual(rows)
			expect(single).not.toHaveBeenCalled()
			await waitFor(() => {
				expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0)
			})
			ui.unmount()
			client.clear()
		},
	)
}

it('applies provider defaults before connection and leaves disabled UI features disabled', async () => {
	const kit = kits.shadcn
	const client = new QueryClient()
	const source = sourceFactory({ key: ['defaults'], getAll: () => Promise.resolve([{ id: '1', name: 'Ada' }]) })
	const columns = kit.createColumns<User>([{ accessorKey: 'name' }])
	function Probe() {
		const grid = useGridOptions()
		return <span data-testid='defaults'>{String(grid.globalFiltering !== undefined)}</span>
	}
	const view = render(
		<QueryClientProvider client={client}>
			<DataGridOptionsProvider defaults={{ globalFiltering: true, pagination: { pageSize: 7 } }}>
				<kit.DataGrid
					dataSource={fixtureSource(source)}
					columns={columns}
					sorting={false}
				>
					<Probe />
				</kit.DataGrid>
			</DataGridOptionsProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(screen.getByTestId('defaults')).toHaveTextContent('true'))
	const query = client
		.getQueryCache()
		.getAll()
		.find((q) => q.queryKey[0] === 'defaults')
	expect(query?.queryKey).toMatchObject(['defaults', 'list', { pagination: { pageSize: 7 } }])
	view.unmount()
	client.clear()
})

it('publishes fetching and errors to retained children without discarding existing rows', async () => {
	const kit = kits.shadcn
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
	let rejectRefresh!: (error: Error) => void
	const fetcher = vi.fn<() => Promise<User[]>>()
	fetcher.mockResolvedValueOnce([{ id: '1', name: 'Ada' }])
	fetcher.mockImplementationOnce(
		() =>
			new Promise((_resolve, reject) => {
				rejectRefresh = reject
			}),
	)
	const source = sourceFactory({ key: ['background'], getAll: fetcher })
	function Status() {
		const fetching = useDataGridState((state) => state.loading.isFetching)
		const failed = useDataGridState((state) => state.loading.isError)
		return (
			<span data-testid='status'>
				{String(fetching)}:{String(failed)}
			</span>
		)
	}
	const retained = (
		<>
			<Status />
			<kit.DataGrid.Table />
		</>
	)
	const ui = render(
		<QueryClientProvider client={client}>
			<kit.DataGrid
				dataSource={fixtureSource(source)}
				columns={[{ accessorKey: 'name' }]}
			>
				{retained}
			</kit.DataGrid>
		</QueryClientProvider>,
	)
	await screen.findByText('Ada')
	let refresh!: Promise<void>
	act(() => {
		refresh = client.invalidateQueries({ queryKey: ['background'] })
	})
	await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('true:false'))
	expect(screen.getByText('Ada')).toBeInTheDocument()
	await act(async () => {
		rejectRefresh(new Error('offline'))
		await refresh
	})
	await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('false:true'))
	expect(screen.getByText('Ada')).toBeInTheDocument()
	ui.unmount()
	client.clear()
})

it('keeps the built-in global search debounce', async () => {
	const kit = kits.shadcn
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
	const fetcher = vi.fn(() => Promise.resolve([{ id: '1', name: 'Ada' }]))
	const source = sourceFactory({ key: ['debounce'], getAll: fetcher })
	const ui = render(
		<QueryClientProvider client={client}>
			<kit.DataGrid
				dataSource={fixtureSource(source)}
				columns={[{ accessorKey: 'name' }]}
				globalFiltering={{ debounce: 50 }}
			>
				<kit.DataGrid.GlobalFilterInput />
				<kit.DataGrid.Table />
			</kit.DataGrid>
		</QueryClientProvider>,
	)
	await screen.findByText('Ada')
	const input = screen.getByRole('searchbox')
	fireEvent.change(input, { target: { value: 'G' } })
	fireEvent.change(input, { target: { value: 'Gr' } })
	fireEvent.change(input, { target: { value: 'Grace' } })
	expect(fetcher).toHaveBeenCalledTimes(1)
	await waitFor(() => {
		expect(fetcher).toHaveBeenCalledTimes(2)
	})
	const query = client
		.getQueryCache()
		.getAll()
		.find((q) => q.queryKey[0] === 'debounce' && q.getObserversCount() > 0)
	expect(query?.queryKey).toMatchObject(['debounce', 'list', { globalFilter: 'Grace' }])
	ui.unmount()
	client.clear()
})

it.each([false, true])('hides custom actions until the controlled selection resets (cached=%s)', async (cached) => {
	const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
	const archive = vi.fn()
	const presented = vi.fn()
	const sources = {
		A: sourceFactory({ key: ['selection-owner', 'A'], getAll: () => Promise.resolve([{ id: '1', name: 'A' }]) }),
		B: sourceFactory({ key: ['selection-owner', 'B'], getAll: () => Promise.resolve([{ id: '1', name: 'B' }]) }),
	}
	const Grid = kits.shadcn.DataGrid
	const selection = {
		onChange: vi.fn(),
		bar: {
			actions: ({ selectedRows }: { selectedRows: { original: User }[] }) => {
				const names = selectedRows.map((row) => row.original.name)
				presented(names)
				return [
					{
						id: 'archive',
						label: 'Archive selection',
						onAction: () => {
							archive(names)
						},
					},
				]
			},
		},
	}
	const columns = kits.shadcn.createColumns<User>([{ accessorKey: 'name' }])
	const tree = (owner: 'A' | 'B', rowSelection: Record<string, true>) => (
		<QueryClientProvider client={client}>
			<Grid
				columns={columns}
				dataSource={fixtureSource(sources[owner])}
				scopeKey={[owner]}
				getRowId={(row) => row.id}
				state={{ rowSelection }}
				selection={selection}
			/>
		</QueryClientProvider>
	)
	const selected = { '1': true } as const
	const h = render(tree('A', selected))
	await screen.findByRole('button', { name: 'Archive selection' })
	if (cached) {
		const { queryKey } = sources.B.queries.list({
			pagination: { pageIndex: 0, pageSize: 20 },
			sorting: [],
			columnFilters: [],
			globalFilter: undefined,
		})
		client.setQueryData(queryKey, [{ id: '1', name: 'B' }])
	}
	presented.mockClear()
	h.rerender(tree('B', selected))
	await screen.findByText('B')
	expect(screen.queryByRole('button', { name: 'Archive selection' })).toBeNull()
	expect(presented).not.toHaveBeenCalledWith(['B'])
	h.rerender(tree('B', {}))
	h.rerender(tree('B', selected))
	fireEvent.click(await screen.findByRole('button', { name: 'Archive selection' }))
	expect(archive).toHaveBeenCalledWith(['B'])
	h.unmount()
	client.clear()
})
