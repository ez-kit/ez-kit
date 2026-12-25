import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { proxy, useSnapshot } from 'valtio'
import { expect, it, vi } from 'vitest'

import { createContextStore } from '../create-context-store'
import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist, persistControls, persistStatus } from './index'

import type { PersistBinding, StoredSnapshot } from './index'

it('preserves proxy identity and applies a reactive object source without a write echo', async () => {
	type State = { theme: string; sidebarOpen: boolean }
	let notify: (() => void) | undefined
	let stored: StoredSnapshot<Pick<State, 'theme'>> = { state: { theme: 'dark' } }
	const write = vi.fn((value: typeof stored) => {
		stored = value
	})
	const storage: PersistBinding<Pick<State, 'theme'>> = {
		read: () => stored,
		write,
		remove: () => undefined,
		subscribe(listener) {
			notify = listener
			return () => {
				notify = undefined
			}
		},
	}
	const defaults = { theme: 'light', sidebarOpen: true }
	const context = createContextStore(() =>
		persist(proxy<State>({ ...defaults }), {
			storage,
			partialize: ({ theme }) => ({ theme }),
		}),
	)
	function View() {
		const store = context.useStore()
		const status = useSnapshot(persistStatus(store))
		const { theme, sidebarOpen } = context.useSnapshot()
		return (
			<button
				onClick={() => {
					store.theme = 'blue'
					void persistControls(store).flush()
				}}
			>
				{theme} {String(sidebarOpen)} {status.restore}
			</button>
		)
	}
	const view = render(
		<context.Provider>
			<View />
		</context.Provider>,
	)
	await waitFor(() => expect(screen.getByRole('button')).toHaveTextContent('dark true ready'))
	await act(async () => {
		screen.getByRole('button').click()
		await Promise.resolve()
	})
	expect(stored.state).toEqual({ theme: 'blue' })
	await act(async () => {
		stored = { state: { theme: 'light' } }
		notify?.()
		await Promise.resolve()
	})
	expect(screen.getByRole('button')).toHaveTextContent('light true ready')
	expect(write).toHaveBeenCalledOnce()
	view.unmount()
	expect(notify).toBeUndefined()
})

it('exposes controls in configuration order and restores only the selected source', async () => {
	type State = { width: number; height: number }
	const readWidth = vi.fn(() => ({ state: { width: 720 } }))
	const readHeight = vi.fn(() => ({ state: { height: 480 } }))
	const store = persist<State>(proxy<State>({ width: 320, height: 240 }), [
		{
			storage: { read: readWidth, write: vi.fn(), remove: vi.fn() },
			partialize: ({ width }) => ({ width }),
		},
		{
			storage: { read: readHeight, write: vi.fn(), remove: vi.fn() },
			partialize: ({ height }) => ({ height }),
		},
	])
	const controls = persistControls(store)
	await Promise.resolve()
	expect(await controls.flushAll()).toHaveLength(2)
	expect(controls.status).toBe(controls.sources[0]?.status)
	await controls.sources[1]?.restore()
	expect(readWidth).toHaveBeenCalledOnce()
	expect(readHeight).toHaveBeenCalledTimes(2)
	expect(store).toMatchObject({ width: 720, height: 480 })
	controls.dispose()
})

it('connects a Valtio proxy to the global router service', async () => {
	const filters = createContextStore(() =>
		persist(proxy({ q: '', page: 1 }), {
			storage: createSearchParamsStorage({ history: 'push' }),
			partialize: ({ q, page }) => ({ q, page }),
		}),
	)
	function View() {
		const { q, page } = filters.useSnapshot()
		const store = filters.useStore()
		const { search } = useLocation()
		const navigate = useNavigate()
		return (
			<>
				<p>
					{q} · {page} · {search}
				</p>
				<button
					type='button'
					onClick={() => {
						store.page = 3
						void persistControls(store).flush()
					}}
				>
					Third page
				</button>
				<button
					type='button'
					onClick={() => void navigate(-1)}
				>
					Back
				</button>
			</>
		)
	}
	render(
		<MemoryRouter initialEntries={['/products?q=boots&page=2']}>
			<ReactRouterPersistProvider>
				<filters.Provider>
					<View />
				</filters.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	await waitFor(() => expect(screen.getByText('boots · 2 · ?q=boots&page=2')).toBeInTheDocument())
	await act(async () => {
		screen.getByRole('button', { name: 'Third page' }).click()
		await Promise.resolve()
	})
	expect(screen.getByText('boots · 3 · ?q=boots&page=3')).toBeInTheDocument()
	await act(async () => {
		screen.getByRole('button', { name: 'Back' }).click()
		await Promise.resolve()
	})
	expect(screen.getByText('boots · 2 · ?q=boots&page=2')).toBeInTheDocument()
})

it('shares URL ownership across enabled Providers for the same cached proxy', async () => {
	const cache = createStoreCache()
	const filters = cache.createCachedStore(() => persist(proxy({ page: 1 }), { storage: createSearchParamsStorage() }), {
		name: 'filters',
	})
	function View() {
		const store = filters.useStore()
		const { page } = filters.useSnapshot()
		const { search } = useLocation()
		return (
			<button
				type='button'
				onClick={() => {
					store.page++
					void persistControls(store).flush()
				}}
			>
				{page} · {search}
			</button>
		)
	}
	function App({ first, second }: { first: boolean; second: boolean }) {
		return (
			<MemoryRouter initialEntries={['/?page=2']}>
				<ReactRouterPersistProvider>
					<cache.Provider>
						<filters.Provider
							id='same'
							persist={{ url: first }}
						>
							<View />
						</filters.Provider>
						<filters.Provider
							id='same'
							persist={{ url: second }}
						>
							{null}
						</filters.Provider>
					</cache.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>
		)
	}
	const { rerender } = render(
		<App
			first
			second
		/>,
	)
	const button = screen.getByRole('button')
	expect(button).toHaveTextContent('2 · ?page=2')
	rerender(
		<App
			first={false}
			second
		/>,
	)
	await act(async () => {
		button.click()
		await Promise.resolve()
	})
	expect(button).toHaveTextContent('3 · ?page=3')
	rerender(
		<App
			first={false}
			second={false}
		/>,
	)
	await act(async () => {
		button.click()
		await Promise.resolve()
	})
	expect(button).toHaveTextContent('4 · ?page=3')
	rerender(
		<App
			first
			second={false}
		/>,
	)
	expect(button).toHaveTextContent('3 · ?page=3')
})
