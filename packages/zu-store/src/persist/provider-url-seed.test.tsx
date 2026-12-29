import { act, waitFor } from '@testing-library/react'
import { StrictMode, useLayoutEffect } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { expect, it } from 'vitest'
import { createStore } from 'zustand/vanilla'

import { createContextStore } from '../create-context-store'
import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist } from './index'

it('seeds ordinary and cached Providers from the route before their first child render, including hydration', async () => {
	type State = { page: number; count: number; mode: string }
	const ordinary = createContextStore(() =>
		createStore<State>()(
			persist(() => ({ page: 1, count: 2, mode: 'default' }), { storage: createSearchParamsStorage() }),
		),
	)
	const cache = createStoreCache()
	const cached = cache.createCachedStore(
		() => createStore<{ score: number }>()(persist(() => ({ score: 0 }), { storage: createSearchParamsStorage() })),
		{ name: 'seed-test' },
	)
	const renderValues: string[] = []
	let ordinaryNotifications = 0
	function OrdinaryChild() {
		const store = ordinary.useStore()
		useLayoutEffect(
			() =>
				store.subscribe(() => {
					ordinaryNotifications += 1
				}),
			[store],
		)
		const state = ordinary.useSelector(({ page, count, mode }) => `${String(page)}/${String(count)}/${mode}`)
		renderValues.push(`ordinary:${state}`)
		return <span>ordinary:{state}</span>
	}
	function CachedChild() {
		const score = cached.useSelector((state) => state.score)
		renderValues.push(`cached:${String(score)}`)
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
		() => createStore<{ page: number }>()(persist(() => ({ page: 1 }), { storage: createSearchParamsStorage() })),
		{ name: 'warm-url' },
	)
	const renderedPages: number[] = []
	function Child() {
		const page = table.useSelector((state) => state.page)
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
	const { createRoot } = await import('react-dom/client')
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
		table.getFromCache({ id: 'main' })?.setState({ page: 6 })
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

it('does not restore URL fields for a Provider with URL persistence disabled', async () => {
	const table = createContextStore(() =>
		createStore<{ page: number }>()(persist(() => ({ page: 1 }), { storage: createSearchParamsStorage() })),
	)
	const renderedPages: number[] = []
	function Child() {
		const page = table.useSelector((state) => state.page)
		renderedPages.push(page)
		return <span>{page}</span>
	}
	const { createRoot } = await import('react-dom/client')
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
		() =>
			createStore<{ page: number }>()(
				persist(() => ({ page: 1 }), { storage: createSearchParamsStorage({ restoreBehavior: 'store' }) }),
			),
		{ name: 'empty-url' },
	)
	function Page() {
		return <span>{table.useSelector((state) => state.page)}</span>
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
		table.getFromCache({ id: 'main' })?.setState({ page: 6 })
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

it('does not reapply a non-idempotent render merge during StrictMode effect replay', async () => {
	const merged: number[][] = []
	const table = createContextStore(() =>
		createStore<{ page: number }>()(
			persist(() => ({ page: 1 }), {
				storage: createSearchParamsStorage(),
				merge: (value: { page: number }, state: { page: number }) => {
					merged.push([state.page, value.page])
					return { page: state.page + value.page }
				},
			}),
		),
	)
	function Child() {
		return <span>{table.useSelector((state) => state.page)}</span>
	}
	const { createRoot } = await import('react-dom/client')
	const container = document.createElement('div')
	const root = createRoot(container)
	await act(async () => {
		root.render(
			<StrictMode>
				<MemoryRouter initialEntries={['/?page=5']}>
					<ReactRouterPersistProvider>
						<table.Provider>
							<Child />
						</table.Provider>
					</ReactRouterPersistProvider>
				</MemoryRouter>
			</StrictMode>,
		)
		await Promise.resolve()
	})
	expect(container.textContent).toBe('6')
	expect(merged).toEqual([[1, 5]])
	act(() => {
		root.unmount()
	})
})

it('keeps a child layout edit made before the URL subscription and publishes it', async () => {
	const table = createContextStore(() =>
		createStore<{ page: number }>()(
			persist(() => ({ page: 1 }), { storage: createSearchParamsStorage({ restoreBehavior: 'store' }) }),
		),
	)
	function Child() {
		const store = table.useStore()
		useLayoutEffect(() => {
			store.setState({ page: 6 })
		}, [store])
		return <span>{table.useSelector((state) => state.page)}</span>
	}
	function App() {
		const location = useLocation()
		return (
			<>
				<output>{location.search}</output>
				<ReactRouterPersistProvider>
					<table.Provider>
						<Child />
					</table.Provider>
				</ReactRouterPersistProvider>
			</>
		)
	}
	const { createRoot } = await import('react-dom/client')
	const container = document.createElement('div')
	const root = createRoot(container)
	act(() => {
		root.render(
			<MemoryRouter initialEntries={['/?page=5']}>
				<App />
			</MemoryRouter>,
		)
	})
	await waitFor(() => {
		expect(container.querySelector('output')?.textContent).toBe('?page=6')
	})
	expect(container.querySelector('span')?.textContent).toBe('6')
	act(() => {
		root.unmount()
	})
})
