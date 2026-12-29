import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { createStore } from 'zustand/vanilla'

import { createContextStore } from '../create-context-store'
import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import {
	createJSONStorage,
	FutureVersionError,
	localStorageAdapter,
	persist,
	sessionStorageAdapter,
	snapshotStorageKey,
} from './index'

import type { PersistBinding, StoredSnapshot } from './index'

afterEach(() => {
	localStorage.clear()
	sessionStorage.clear()
	vi.useRealTimers()
})

it('protects early edits and serializes reset before a later write', async () => {
	type State = { width: number; theme: string }
	let receive: (value: StoredSnapshot<State>) => void = () => undefined
	const operations: string[] = []
	const storage: PersistBinding<State> = {
		read: () =>
			new Promise((resolve) => {
				receive = resolve
			}),
		write: ({ state }) => {
			operations.push(JSON.stringify(state))
		},
		remove: () => {
			operations.push('remove')
		},
	}
	const store = createStore<State>()(persist(() => ({ width: 320, theme: 'light' }), { storage }))
	await Promise.resolve()
	expect(store.persist.status.getState().restore).toBe('pending')
	store.setState({ theme: 'dark' })
	receive({ state: { width: 500, theme: 'blue' } })
	await store.persist.flush()
	expect(store.getState()).toEqual({ width: 500, theme: 'dark' })
	const reset = store.persist.reset()
	store.setState({ width: 640 })
	await reset
	await store.persist.flush()
	expect(operations).toEqual(['{"width":500,"theme":"dark"}', 'remove', '{"width":640,"theme":"light"}'])
	store.persist.dispose()
})

it('clears edits made between two calls to a pending reset', async () => {
	let acknowledge: () => void = () => undefined
	const remove = vi.fn(
		() =>
			new Promise<void>((resolve) => {
				acknowledge = resolve
			}),
	)
	const write = vi.fn()
	const store = createStore<{ count: number }>()(
		persist(() => ({ count: 0 }), {
			storage: { read: () => ({ state: { count: 10 } }), write, remove },
		}),
	)
	await Promise.resolve()
	const first = store.persist.reset()
	store.setState({ count: 3 })
	const second = store.persist.reset()
	await Promise.resolve()
	await Promise.resolve()
	acknowledge()
	await Promise.all([first, second])
	await store.persist.flush()
	expect(store.getState().count).toBe(0)
	expect(remove).toHaveBeenCalledOnce()
	expect(write).not.toHaveBeenCalled()
	store.persist.dispose()
})

it('blocks writes on timeout and accepts a retry without applying an obsolete result', async () => {
	vi.useFakeTimers()
	const reads: ((value: StoredSnapshot<{ count: number }> | null) => void)[] = []
	const write = vi.fn()
	const store = createStore<{ count: number }>()(
		persist(() => ({ count: 0 }), {
			storage: {
				read: () =>
					new Promise<StoredSnapshot<{ count: number }> | null>((resolve) => {
						reads.push(resolve)
					}),
				write,
				remove: () => undefined,
			},
			restore: { timeoutMs: 10 },
		}),
	)
	await vi.advanceTimersByTimeAsync(10)
	expect(store.persist.status.getState().restore).toBe('timeout')
	store.setState({ count: 2 })
	await expect(store.persist.flush()).rejects.toThrow('timed out')
	expect(write).not.toHaveBeenCalled()
	const retry = store.persist.restore({ timeoutMs: null })
	reads[0]?.({ state: { count: 9 } })
	reads[1]?.(null)
	await retry
	expect(store.getState().count).toBe(2)
	await store.persist.flush()
	expect(write).toHaveBeenCalledOnce()
	store.persist.dispose()
})

it.each(['acknowledges', 'rejects'])('keeps a future-version error when an older write %s', async (outcome) => {
	type State = { count: number }
	let snapshot: StoredSnapshot<State> = { state: { count: 0 }, version: 1 }
	let finishWrite = (): void => undefined
	let signalWrite = (): void => undefined
	const writeError = new Error('Write rejected')
	const writing = new Promise<void>((resolve) => {
		signalWrite = resolve
	})
	const store = createStore<State>()(
		persist(() => ({ count: 0 }), {
			version: 1,
			storage: {
				read: () => snapshot,
				write: () =>
					new Promise<void>((resolve, reject) => {
						finishWrite = () => {
							if (outcome === 'rejects') reject(writeError)
							else resolve()
						}
						signalWrite()
					}),
				remove: () => undefined,
			},
		}),
	)
	await Promise.resolve()
	store.setState({ count: 2 })
	const flushed = store.persist.flush()
	const writeResult = outcome === 'rejects' ? expect(flushed).rejects.toBe(writeError) : flushed
	await writing

	snapshot = { state: { count: 3 }, version: 2 }
	const restore = await store.persist.restore()
	expect(restore.status).toBe('error')
	expect(restore.error).toBeInstanceOf(FutureVersionError)

	finishWrite()
	await writeResult
	expect(store.persist.status.getState()).toMatchObject({
		restore: 'error',
		write: outcome === 'rejects' ? 'error' : 'idle',
		writeBlocked: 'future-version',
		error: restore.error,
	})
	await expect(store.persist.flush()).rejects.toBe(restore.error)
	store.persist.dispose()
})

it('runs context persistence at commit and observes same-tab adapter writes without echo', async () => {
	const raw = localStorageAdapter()
	const storage = createJSONStorage(raw)
	raw.setItem('prefs', '{"state":{"width":500}}')
	const context = createContextStore(() =>
		createStore<{ width: number }>()(persist(() => ({ width: 320 }), { storage, name: 'prefs' })),
	)
	function Width() {
		return <span>{context.useSelector((state) => state.width)}</span>
	}
	const view = render(
		<context.Provider>
			<Width />
		</context.Provider>,
	)
	expect(screen.getByText('500')).toBeInTheDocument()
	await act(async () => {
		raw.setItem('prefs', '{"state":{"width":640}}')
		await Promise.resolve()
	})
	expect(screen.getByText('640')).toBeInTheDocument()
	expect(raw.getItem('prefs')).toBe('{"state":{"width":640}}')
	view.unmount()
})

it('rehydrates the same cached route store on direct navigation, Back and a revisit', async () => {
	type SalesState = { status: string; pinned: boolean }
	const cache = createStoreCache()
	const sales = cache.createCachedStore(
		() =>
			createStore<SalesState>()(
				persist((): SalesState => ({ status: 'open', pinned: false }), {
					storage: createSearchParamsStorage(),
					partialize: ({ status }) => ({ status }),
				}),
			),
		{ name: 'sales' },
	)
	const instances = new Set<object>()
	let navigate: ReturnType<typeof useNavigate> | undefined
	function View() {
		const store = sales.useStore()
		instances.add(store)
		const status = sales.useSelector((state) => state.status)
		const { search, hash } = useLocation()
		return (
			<>
				<span>{status}</span>
				<output>{search + hash}</output>
				<button
					type='button'
					onClick={() => {
						store.setState({ status: 'shipped' })
					}}
				>
					Ship
				</button>
			</>
		)
	}
	function RoutesWithNavigation() {
		navigate = useNavigate()
		return (
			<Routes>
				<Route
					path='/sales'
					element={
						<sales.Provider
							id='dash'
							gcTime={Infinity}
						>
							<View />
						</sales.Provider>
					}
				/>
				<Route
					path='/finance'
					element={<span>finance</span>}
				/>
			</Routes>
		)
	}
	render(
		<MemoryRouter initialEntries={['/sales?status=overdue']}>
			<ReactRouterPersistProvider>
				<cache.Provider>
					<RoutesWithNavigation />
				</cache.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	expect(screen.getByText('overdue')).toBeInTheDocument()
	await act(async () => {
		await navigate?.('/sales?status=paid&lang=en#details')
	})
	expect(screen.getByText('paid')).toBeInTheDocument()
	await act(async () => {
		screen.getByRole('button', { name: 'Ship' }).click()
		await new Promise((resolve) => setTimeout(resolve, 0))
	})
	expect(screen.getByText('?status=shipped&lang=en#details')).toBeInTheDocument()
	await act(async () => {
		await navigate?.(-1)
	})
	expect(screen.getByText('overdue')).toBeInTheDocument()
	await act(async () => {
		await navigate?.('/finance')
	})
	expect(screen.getByText('finance')).toBeInTheDocument()
	await act(async () => {
		await navigate?.('/sales')
	})
	expect(screen.getByText('open')).toBeInTheDocument()
	expect(instances.size).toBe(1)
})

it('publishes cached values only on a fresh visit without selected parameters', async () => {
	const cache = createStoreCache()
	const sales = cache.createCachedStore(
		() =>
			createStore<{ status: string; page: number }>()(
				persist(() => ({ status: 'open', page: 1 }), {
					storage: createSearchParamsStorage({ restoreBehavior: 'store', history: 'push' }),
				}),
			),
		{ name: 'sales' },
	)
	let navigate: ReturnType<typeof useNavigate>
	function View() {
		const status = sales.useSelector((state) => state.status)
		const page = sales.useSelector((state) => state.page)
		return (
			<span>
				{status}/{page}
			</span>
		)
	}
	function App() {
		navigate = useNavigate()
		const { pathname, search, hash } = useLocation()
		return (
			<>
				<output>{pathname + search + hash}</output>
				{pathname === '/sales' && (
					<sales.Provider
						id='dash'
						gcTime={Infinity}
					>
						<View />
					</sales.Provider>
				)}
			</>
		)
	}
	render(
		<MemoryRouter initialEntries={['/sales', '/other', '/sales?status=paid&page=3']}>
			<ReactRouterPersistProvider>
				<cache.Provider>
					<App />
				</cache.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	async function go(to: string | number) {
		await act(async () => {
			if (typeof to === 'number') await navigate(to)
			else await navigate(to)
		})
	}
	expect(screen.getByText('paid/3')).toBeInTheDocument()
	await go('/other')
	await go('/sales?lang=en#details')
	expect(screen.getByText('paid/3')).toBeInTheDocument()
	expect(screen.getByText('/sales?lang=en&status=paid&page=3#details')).toBeInTheDocument()
	await go(-1)
	expect(screen.getByText('/other')).toBeInTheDocument()
	await go('/sales?page=2')
	expect(screen.getByText('open/2')).toBeInTheDocument()
	await go(-3)
	expect(screen.getByText('/other')).toBeInTheDocument()
	await go(-1)
	expect(screen.getByText('/sales')).toBeInTheDocument()
	expect(screen.getByText('open/1')).toBeInTheDocument()
	await go(2)
	expect(screen.getByText('paid/3')).toBeInTheDocument()
})

it('rejects overlapping fields before connecting any storage', () => {
	const read = vi.fn(() => ({ state: { width: 720 } }))
	const storage = { read, write: vi.fn(), remove: vi.fn() }
	expect(() =>
		createStore<{ width: number }>()(
			persist(() => ({ width: 320 }), [{ storage }, { storage: createSearchParamsStorage() }]),
		),
	).toThrow('Persistence field "width" is selected by both "storage 1" and "URL"')
	expect(read).not.toHaveBeenCalled()
})

it('rejects duplicate storage records across separate localStorage adapters', () => {
	type State = { width: number; height: number }
	expect(() =>
		createStore<State>()(
			persist<State>(
				() => ({ width: 320, height: 240 }),
				[
					{
						name: 'grid',
						storage: createJSONStorage(localStorageAdapter()),
						partialize: ({ width }) => ({ width }),
					},
					{
						name: 'grid',
						storage: createJSONStorage(localStorageAdapter()),
						partialize: ({ height }) => ({ height }),
					},
				],
			),
		),
	).toThrow('Persistence entries 1 and 2 target the same storage record for key "grid"')
})

it('rejects duplicate storage records across JSON wrappers before custom storage I/O', () => {
	type State = { width: number; height: number }
	const raw = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() }
	expect(() =>
		createStore<State>()(
			persist<State>(
				() => ({ width: 320, height: 240 }),
				[
					{ name: 'grid', storage: createJSONStorage(raw), partialize: ({ width }) => ({ width }) },
					{ name: 'grid', storage: createJSONStorage(raw), partialize: ({ height }) => ({ height }) },
				],
			),
		),
	).toThrow('Persistence entries 1 and 2 target the same storage record for key "grid"')
	expect(raw.getItem).not.toHaveBeenCalled()
	expect(raw.setItem).not.toHaveBeenCalled()
})

it('allows the same name in separate storage areas and different names in one area', async () => {
	type State = { width: number; height: number; theme: string }
	const store = createStore<State>()(
		persist<State>(
			() => ({ width: 320, height: 240, theme: 'light' }),
			[
				{
					name: 'grid',
					storage: createJSONStorage(localStorageAdapter()),
					partialize: ({ width }) => ({ width }),
				},
				{
					name: 'grid',
					storage: createJSONStorage(sessionStorageAdapter()),
					partialize: ({ height }) => ({ height }),
				},
				{
					name: 'appearance',
					storage: createJSONStorage(localStorageAdapter()),
					partialize: ({ theme }) => ({ theme }),
				},
			],
		),
	)
	await Promise.resolve()
	store.setState({ width: 720, height: 480, theme: 'dark' })
	await store.persist.flushAll()
	expect(JSON.parse(localStorage.getItem('grid') ?? 'null')).toEqual({ version: 0, state: { width: 720 } })
	expect(JSON.parse(sessionStorage.getItem('grid') ?? 'null')).toEqual({ version: 0, state: { height: 480 } })
	expect(JSON.parse(localStorage.getItem('appearance') ?? 'null')).toEqual({ version: 0, state: { theme: 'dark' } })
	store.persist.dispose()
})

it('restores disjoint fields and returns a settled result for each source', async () => {
	type State = { width: number; height: number }
	const writeBrowser = vi.fn()
	const writeServer = vi.fn(() => {
		throw new Error('offline')
	})
	const store = createStore<State>()(
		persist<State>(
			() => ({ width: 320, height: 240 }),
			[
				{
					partialize: ({ width }) => ({ width }),
					storage: { read: () => ({ state: { width: 720 } }), write: writeBrowser, remove: () => undefined },
				},
				{
					partialize: ({ height }) => ({ height }),
					storage: {
						read: () => Promise.resolve({ state: { width: 500, height: 400 } }),
						write: writeServer,
						remove: () => undefined,
					},
					restore: { timeoutMs: null },
				},
			],
		),
	)
	await Promise.resolve()
	await store.persist.flushAll()
	expect(store.getState()).toEqual({ width: 720, height: 400 })
	expect(writeBrowser).not.toHaveBeenCalled()
	expect(writeServer).not.toHaveBeenCalled()
	store.setState({ width: 800 })
	expect(await store.persist.flushAll()).toEqual([
		{ status: 'fulfilled', value: undefined },
		{ status: 'fulfilled', value: undefined },
	])
	expect(writeBrowser).toHaveBeenCalledWith({ version: 0, state: { width: 800 } }, expect.any(Symbol))
	expect(writeServer).not.toHaveBeenCalled()
	store.setState({ height: 500 })
	const outcomes = await store.persist.flushAll()
	expect(outcomes[0]?.status).toBe('fulfilled')
	expect(outcomes[1]?.status).toBe('rejected')
	expect(writeBrowser).toHaveBeenCalledOnce()
	expect(writeServer).toHaveBeenCalledWith({ version: 0, state: { height: 500 } }, expect.any(Symbol))
	store.persist.dispose()
})

it('separates snapshot keys for cached scopes, including a singleton id', () => {
	const cache = createStoreCache()
	const raw = localStorageAdapter()
	const main = { path: [], name: 'panel', id: 'singleton' }
	const other = { ...main, path: ['devices'] }
	raw.setItem(snapshotStorageKey('layout', main), '{"state":{"width":480}}')
	raw.setItem(snapshotStorageKey('layout', other), '{"state":{"width":960}}')
	const cfg = { name: 'layout', storage: createJSONStorage(raw) }
	const panel = cache.createCachedStore(() => createStore<{ width: number }>()(persist(() => ({ width: 320 }), cfg)), {
		name: 'panel',
	})
	function Panel() {
		return <span>{panel.useSelector((state) => state.width)}</span>
	}
	render(
		<cache.Provider>
			<panel.Provider id='singleton'>
				<Panel />
			</panel.Provider>
			<cache.Scope path={['devices']}>
				<panel.Provider id='singleton'>
					<Panel />
				</panel.Provider>
			</cache.Scope>
		</cache.Provider>,
	)
	expect(screen.getByText('480')).toBeInTheDocument()
	expect(screen.getByText('960')).toBeInTheDocument()
})

it('merges writes from two stores and drops a queued write when leaving their route', async () => {
	const shared = createContextStore(() =>
		createStore<{ q: string }>()(
			persist(() => ({ q: '' }), {
				storage: createSearchParamsStorage({ activeWhen: '/products' }),
				write: { throttleMs: 25 },
			}),
		),
	)
	const paging = createContextStore(() =>
		createStore<{ page: number }>()(
			persist(() => ({ page: 1 }), {
				storage: createSearchParamsStorage({ activeWhen: '/products' }),
			}),
		),
	)

	const finance = createContextStore(() =>
		createStore<{ q: string }>()(persist(() => ({ q: '' }), { storage: createSearchParamsStorage() })),
	)

	function Finance() {
		return <span>Finance: {finance.useSelector((s) => s.q)}</span>
	}

	function Page() {
		const navigate = useNavigate()
		const location = useLocation()
		const search = shared.useStore()
		const paginator = paging.useStore()
		return (
			<>
				<output>{location.pathname + location.search}</output>
				<span>Search: {shared.useSelector((s) => s.q)}</span>
				<Routes>
					<Route
						path='/products'
						element={null}
					/>
					<Route
						path='/finance'
						element={
							<finance.Provider>
								<Finance />
							</finance.Provider>
						}
					/>
				</Routes>
				<button
					type='button'
					onClick={() => {
						search.setState({ q: 'coats' })
						paginator.setState({ page: 2 })
						void Promise.all([paginator.persist.flush(), search.persist.flush()])
					}}
				>
					Save both
				</button>
				<button
					type='button'
					onClick={() => {
						search.setState({ q: 'queued' })
						void navigate('/finance?currency=usd&q=tax')
					}}
				>
					Leave products
				</button>
				<button
					type='button'
					onClick={() => void navigate('/products?q=boots')}
				>
					Return to products
				</button>
			</>
		)
	}

	render(
		<MemoryRouter initialEntries={['/products?lang=en']}>
			<ReactRouterPersistProvider>
				<shared.Provider>
					<paging.Provider>
						<Page />
					</paging.Provider>
				</shared.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	await act(async () => {
		screen.getByRole('button', { name: 'Save both' }).click()
		await Promise.resolve()
	})
	expect(screen.getByText('/products?lang=en&page=2&q=coats')).toBeInTheDocument()
	await act(async () => {
		screen.getByRole('button', { name: 'Leave products' }).click()
		await new Promise((resolve) => setTimeout(resolve, 40))
	})
	expect(screen.getByText('/finance?currency=usd&q=tax')).toBeInTheDocument()
	expect(screen.getByText('Finance: tax')).toBeInTheDocument()
	await act(async () => {
		screen.getByRole('button', { name: 'Return to products' }).click()
		await Promise.resolve()
	})
	expect(screen.getByText('Search: boots')).toBeInTheDocument()
})

it('cancels a queued flush across URL disable and re-enable while keeping other sources connected', async () => {
	type State = { page: number; width: number }
	const storage = { read: vi.fn(() => null), write: vi.fn(), remove: vi.fn() }
	const filters = createContextStore(() =>
		createStore<State>()(
			persist<State>(
				() => ({ page: 1, width: 100 }),
				[
					{ storage: createSearchParamsStorage(), partialize: ({ page }) => ({ page }) },
					{ storage, partialize: ({ width }) => ({ width }) },
				],
			),
		),
	)
	let store!: ReturnType<typeof filters.useStore>
	function View() {
		store = filters.useStore()
		return <output>{useLocation().search}</output>
	}
	function App({ enabled }: { enabled: boolean }) {
		return (
			<MemoryRouter initialEntries={['/?page=2']}>
				<ReactRouterPersistProvider>
					<filters.Provider persist={{ url: enabled }}>
						<View />
					</filters.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>
		)
	}
	const { rerender } = render(<App enabled />)
	const original = store
	original.setState({ page: 3 })
	const pending = original.persist.flush()
	// Commit both changes before the queued write can run in a microtask.
	rerender(<App enabled={false} />)
	original.setState({ page: 4, width: 200 })
	const hidden = original.persist.flushAll()
	rerender(<App enabled />)
	await act(async () => {
		await pending
		await hidden
	})
	expect(store).toBe(original)
	expect(storage.read).toHaveBeenCalledOnce()
	expect(storage.write).toHaveBeenCalledOnce()
	expect(storage.write.mock.calls[0]?.[0]).toMatchObject({ state: { width: 200 } })
	expect(original.getState()).toEqual({ page: 2, width: 200 })
	expect(screen.getByRole('status')).toHaveTextContent('?page=2')
	await act(async () => {
		original.setState({ page: 5 })
		await original.persist.flush()
	})
	expect(screen.getByRole('status')).toHaveTextContent('?page=5')
})

it('restores nested grid URL values with JSON codecs and omits defaults on write', async () => {
	type GridState = {
		sorting: { id: string; desc: boolean }[]
		columnFilters: { id: string; value: unknown }[]
		pagination: { pageIndex: number; pageSize: number; cursor: { after: string | null } }
	}
	const defaults: GridState = {
		sorting: [],
		columnFilters: [],
		pagination: { pageIndex: 0, pageSize: 25, cursor: { after: null } },
	}
	const linked: GridState = {
		sorting: [{ id: 'name', desc: true }],
		columnFilters: [{ id: 'status', value: ['open', 'held'] }],
		pagination: { pageIndex: 3, pageSize: 50, cursor: { after: 'row-24' } },
	}
	const params = new URLSearchParams()
	for (const [key, value] of Object.entries(linked)) params.set(key, JSON.stringify(value))
	const grid = createContextStore(() =>
		createStore<GridState>()(persist(() => defaults, { storage: createSearchParamsStorage() })),
	)
	let store!: ReturnType<typeof grid.useStore>
	function Grid() {
		store = grid.useStore()
		const state = grid.useSelector((value) => value)
		return <span>{JSON.stringify(state)}</span>
	}
	function App() {
		const location = useLocation()
		return (
			<>
				<output>{location.search}</output>
				<grid.Provider>
					<Grid />
				</grid.Provider>
			</>
		)
	}
	render(
		<MemoryRouter initialEntries={[`/grid?${params.toString()}`]}>
			<ReactRouterPersistProvider>
				<App />
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	expect(store.getState()).toEqual(linked)
	expect(screen.getByText(JSON.stringify(linked))).toBeInTheDocument()

	await act(async () => {
		store.setState(defaults)
		await store.persist.flush()
	})
	expect(screen.getByRole('status')).toBeEmptyDOMElement()
	expect(store.getState()).toEqual(defaults)
})
