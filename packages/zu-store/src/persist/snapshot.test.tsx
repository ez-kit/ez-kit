import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { createStore } from 'zustand/vanilla'

import { createContextStore } from '../create-context-store'
import { createStoreCache } from '../store-cache'

import { ReactRouterPersistProvider } from './url/react-router'

import { createJSONStorage, localStorageAdapter, persist, snapshotStorageKey } from './index'

import type { PersistBinding, StoredSnapshot } from './index'

afterEach(() => {
	localStorage.clear()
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
	const cache = createStoreCache()
	const sales = cache.createCachedStore(() => createStore(() => ({ status: 'open', pinned: false })), { name: 'sales' })
	const instances = new Set<object>()
	let navigate: ReturnType<typeof useNavigate> | undefined
	function Sales() {
		const store = sales.useStore()
		instances.add(store)
		return (
			<ReactRouterPersistProvider
				store={store}
				params={['status']}
			>
				<View />
			</ReactRouterPersistProvider>
		)
	}
	function View() {
		const store = sales.useStore()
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
							<Sales />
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
			<cache.Provider>
				<RoutesWithNavigation />
			</cache.Provider>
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

it('selects higher-priority values and returns a settled result for each source', async () => {
	const writeFast = vi.fn()
	const writeSlow = vi.fn(() => {
		throw new Error('offline')
	})
	const store = createStore<{ width: number }>()(
		persist(
			() => ({ width: 320 }),
			[
				{
					source: 'browser',
					priority: 2,
					storage: { read: () => ({ state: { width: 720 } }), write: writeFast, remove: () => undefined },
				},
				{
					source: 'server',
					storage: {
						read: () => Promise.resolve({ state: { width: 500 } }),
						write: writeSlow,
						remove: () => undefined,
					},
					restore: { timeoutMs: null },
				},
			],
		),
	)
	await Promise.resolve()
	await store.persist.flushAll()
	expect(store.getState().width).toBe(720)
	store.setState({ width: 800 })
	const outcomes = await store.persist.flushAll()
	expect(outcomes.browser?.status).toBe('fulfilled')
	expect(outcomes.server?.status).toBe('rejected')
	expect(writeFast).toHaveBeenCalledOnce()
	expect(writeSlow).toHaveBeenCalledOnce()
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
