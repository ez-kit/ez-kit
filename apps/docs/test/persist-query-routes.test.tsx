import { createStoreCache } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { expect, it } from 'vitest'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

it.each(['native', 'cache', 'selector'])(
	'keeps %s reads aligned with the route through Back and Forward',
	async (reader) => {
		const cache = createStoreCache()
		const route = cache.createCachedStore(
			() =>
				createStore<{ page: number }>()(
					persist(() => ({ page: 1 }), { storage: createSearchParamsStorage({ activeWhen: '/:id' }) }),
				),
			{ name: 'query-routes-zustand' },
		)
		const calls: string[] = []
		const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
		let navigate!: ReturnType<typeof useNavigate>

		function RouteQuery() {
			const store = route.useStore()
			const native = useStore(store, (state) => state.page)
			const cached = route.useFromCache({ id: 'route' }, (state) => state?.page)
			const selected = route.useSelector((state) => state.page)
			const page = reader === 'native' ? native : reader === 'cache' ? cached : selected
			const { pathname } = useLocation()

			useQuery({
				queryKey: [pathname, page],
				queryFn: () => {
					calls.push(`${pathname}?page=${String(page)}`)
					return Promise.resolve(pathname)
				},
			})
			return (
				<output>
					{pathname}?page={page}
				</output>
			)
		}

		function App() {
			navigate = useNavigate()
			return (
				<cache.Provider>
					<route.Provider id='route'>
						<RouteQuery />
					</route.Provider>
				</cache.Provider>
			)
		}

		render(
			<MemoryRouter initialEntries={['/A?page=5']}>
				<QueryClientProvider client={client}>
					<ReactRouterPersistProvider>
						<App />
					</ReactRouterPersistProvider>
				</QueryClientProvider>
			</MemoryRouter>,
		)
		expect(await screen.findByText('/A?page=5')).toBeInTheDocument()
		await waitFor(() => {
			expect(calls).toEqual(['/A?page=5'])
		})

		await act(async () => {
			await navigate('/B?page=7')
		})
		expect(await screen.findByText('/B?page=7')).toBeInTheDocument()
		await waitFor(() => {
			expect(calls).toEqual(['/A?page=5', '/B?page=7'])
		})

		await act(async () => {
			await navigate(-1)
		})
		expect(await screen.findByText('/A?page=5')).toBeInTheDocument()
		await act(async () => {
			await navigate(1)
		})
		expect(await screen.findByText('/B?page=7')).toBeInTheDocument()
		await waitFor(() => {
			expect(calls).toEqual(['/A?page=5', '/B?page=7'])
		})
		expect(calls).not.toContain('/B?page=5')
		expect(calls).not.toContain('/A?page=7')
		client.clear()
	},
)
