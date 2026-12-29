import { act, waitFor } from '@testing-library/react'
import { StrictMode, useLayoutEffect } from 'react'
import { hydrateRoot, createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { proxy, subscribe } from 'valtio'
import { expect, it } from 'vitest'

import { createContextStore } from '../create-context-store'
import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist } from './index'

it('seeds ordinary and cached Providers from the route before their first child render, including hydration', async () => {
	type State = { page: number; count: number; mode: string }
	const ordinary = createContextStore(() => {
		const state: State = proxy({ page: 1, count: 2, mode: 'default' })
		return persist(state, { storage: createSearchParamsStorage() })
	})
	const cache = createStoreCache()
	const cached = cache.createCachedStore(
		() => {
			const state = proxy({ score: 0 })
			return persist(state, { storage: createSearchParamsStorage() })
		},
		{ name: 'seed-test' },
	)
	const renderValues: string[] = []
	let ordinaryNotifications = 0
	function OrdinaryChild() {
		const store = ordinary.useStore()
		useLayoutEffect(
			() =>
				subscribe(store, () => {
					ordinaryNotifications += 1
				}),
			[store],
		)
		const state = ordinary.useSnapshot()
		const value = `${String(state.page)}/${String(state.count)}/${state.mode}`
		renderValues.push(`ordinary:${value}`)
		return <span>ordinary:{value}</span>
	}
	function CachedChild() {
		const score = String(cached.useSnapshot().score)
		renderValues.push(`cached:${score}`)
		return <span>cached:{score}</span>
	}
	function App() {
		return (
			<MemoryRouter initialEntries={['/items?page=8&count=invalid&score=4']}>
				<ReactRouterPersistProvider>
					<cache.Provider>
						<StrictMode>
							<ordinary.Provider>
								<OrdinaryChild />
							</ordinary.Provider>
							<cached.Provider id='main'>
								<CachedChild />
							</cached.Provider>
						</StrictMode>
					</cache.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>
		)
	}
	const container = document.createElement('div')
	container.innerHTML = renderToString(<App />)
	expect(container.textContent).toContain('ordinary:8/2/default')
	expect(container.textContent).toContain('cached:4')
	renderValues.length = 0
	let root: ReturnType<typeof hydrateRoot> | undefined
	await act(async () => {
		root = hydrateRoot(container, <App />)
		await Promise.resolve()
	})
	expect(renderValues.find((value) => value.startsWith('ordinary:'))).toBe('ordinary:8/2/default')
	expect(renderValues.find((value) => value.startsWith('cached:'))).toBe('cached:4')
	expect(container.textContent).toContain('ordinary:8/2/default')
	expect(container.textContent).toContain('cached:4')
	expect(ordinaryNotifications).toBe(0)
	act(() => {
		root?.unmount()
	})
})

it('lets the URL win over a warm cached value on remount', async () => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() => {
			const state = proxy({ page: 1 })
			return persist(state, { storage: createSearchParamsStorage() })
		},
		{ name: 'warm-url' },
	)
	const renderedPages: number[] = []
	function Child() {
		const page = table.useSnapshot().page
		renderedPages.push(page)
		return <span>{page}</span>
	}
	let navigateRoute!: ReturnType<typeof useNavigate>
	function RouteContent({ show, enabled }: { show: boolean; enabled: boolean }) {
		navigateRoute = useNavigate()
		const location = useLocation()
		return (
			<>
				<output>{location.search}</output>
				<ReactRouterPersistProvider>
					<cache.Provider>
						{show && (
							<table.Provider
								id='main'
								persist={{ url: enabled }}
							>
								<Child />
							</table.Provider>
						)}
					</cache.Provider>
				</ReactRouterPersistProvider>
			</>
		)
	}
	function App({ show, enabled }: { show: boolean; enabled: boolean }) {
		return (
			<MemoryRouter initialEntries={['/?page=9']}>
				<RouteContent
					show={show}
					enabled={enabled}
				/>
			</MemoryRouter>
		)
	}
	const container = document.createElement('div')
	const root = createRoot(container)
	act(() => {
		root.render(
			<App
				show
				enabled={false}
			/>,
		)
	})
	expect(container.textContent).toContain('1')
	act(() => {
		const store = table.getFromCache({ id: 'main' })
		if (store) store.page = 6
		root.render(
			<App
				show={false}
				enabled={false}
			/>,
		)
	})
	await act(async () => {
		renderedPages.length = 0
		await navigateRoute('/?page=9')
		root.render(
			<App
				show
				enabled
			/>,
		)
		await Promise.resolve()
	})
	expect(renderedPages[0]).toBe(9)
	expect(container.textContent).not.toContain('6')
	act(() => {
		root.unmount()
	})
})

it('does not restore URL fields for a Provider with URL persistence disabled', () => {
	const table = createContextStore(() => persist(proxy({ page: 1 }), { storage: createSearchParamsStorage() }))
	const renderedPages: number[] = []
	function Child() {
		const page = table.useSnapshot().page
		renderedPages.push(page)
		return <span>{page}</span>
	}
	const container = document.createElement('div')
	const root = createRoot(container)
	act(() => {
		root.render(
			<MemoryRouter initialEntries={['/?page=8']}>
				<ReactRouterPersistProvider>
					<table.Provider persist={{ url: false }}>
						<Child />
					</table.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>,
		)
	})
	expect(container.textContent).toBe('1')
	act(() => {
		root.unmount()
	})
})

it('publishes a warm nondefault store when restoreBehavior is store and the route has no fields', async () => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() => persist(proxy({ page: 1 }), { storage: createSearchParamsStorage({ restoreBehavior: 'store' }) }),
		{ name: 'empty-url' },
	)
	function Page() {
		return <span>{table.useSnapshot().page}</span>
	}
	function App({ enabled }: { enabled: boolean }) {
		const location = useLocation()
		return (
			<>
				<output>{location.search}</output>
				<cache.Provider>
					<table.Provider
						id='main'
						persist={{ url: enabled }}
					>
						<Page />
					</table.Provider>
				</cache.Provider>
			</>
		)
	}
	const { createRoot } = await import('react-dom/client')
	const container = document.createElement('div')
	const root = createRoot(container)
	act(() => {
		root.render(
			<MemoryRouter initialEntries={['/']}>
				<ReactRouterPersistProvider>
					<App enabled={false} />
				</ReactRouterPersistProvider>
			</MemoryRouter>,
		)
	})
	act(() => {
		const store = table.getFromCache({ id: 'main' })
		if (store) store.page = 6
		root.render(
			<MemoryRouter initialEntries={['/']}>
				<ReactRouterPersistProvider>
					<App enabled />
				</ReactRouterPersistProvider>
			</MemoryRouter>,
		)
	})
	await waitFor(() => {
		expect(container.querySelector('output')?.textContent).toBe('?page=6')
	})
	act(() => {
		root.unmount()
	})
})

it('projects the returning URL into snapshots and selectors without replacing the write proxy', () => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() =>
			persist(proxy({ page: 1, label: 'cached' }), {
				storage: createSearchParamsStorage(),
				partialize: ({ page }) => ({ page }),
			}),
		{ name: 'activate' },
	)
	const reads: number[][] = []
	const writes: object[] = []
	function Child() {
		const state = table.useSnapshot()
		const page = table.useSelector((s) => s.page)
		const store = table.useStore()
		if (state.label !== 'cached') throw new Error('Unselected field lost')
		reads.push([state.page, page])
		return (
			<table.Subscribe selector={(s) => s.page}>
				{(selected, raw) => {
					writes.push(raw, store)
					return <span>{selected}</span>
				}}
			</table.Subscribe>
		)
	}
	function App({ active }: { active: boolean }) {
		return (
			<MemoryRouter initialEntries={['/?page=7']}>
				<ReactRouterPersistProvider>
					<cache.Provider>
						<table.Provider
							id='one'
							persist={{ url: active }}
						>
							<Child />
						</table.Provider>
					</cache.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>
		)
	}
	const container = document.createElement('div')
	const root = createRoot(container)
	act(() => {
		root.render(<App active={false} />)
	})
	expect(reads[0]).toEqual([1, 1])
	reads.length = 0
	act(() => {
		root.render(<App active />)
	})
	expect(reads[0]).toEqual([7, 7])
	expect(container.textContent).toBe('7')
	expect(new Set(writes).size).toBe(1)
	act(() => {
		root.unmount()
	})
})
