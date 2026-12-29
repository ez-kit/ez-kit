import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter, RouterProvider, useLocation, useNavigate, useParams } from 'react-router'
import { describe, expect, it } from 'vitest'

import { createUrlStores } from './persist-test-stores'

describe.each(['zu-store', 'va-store'] as const)('%s', (binding) => {
	it.each(['native', 'cache', 'selector'])(
		'keeps %s reads aligned with the route through Back and Forward',
		async (reader) => {
			const {
				cache,
				table: route,
				ReactRouterPersistProvider,
				useNativePage,
			} = createUrlStores(binding, { activeWhen: '/:id' }, {})
			const calls: string[] = []
			const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
			let navigate!: ReturnType<typeof useNavigate>

			function RouteQuery() {
				const native = useNativePage()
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

	// ADR 0052: a common child shares the destination route across both readers.
	// Characterize the extra requests separately from the supported sibling layout.
	it.each([
		['siblings', 'active', ['A5', 'B7']],
		['siblings', 'disabled', ['A5', 'B7']],
		['siblings', 'removed', ['A5', 'B7']],
		['siblings', 'keyed', ['A5', 'B7']],
		['siblings', 'fragment', ['A5', 'B7']],
		['common child (known limitation)', 'active', ['A5', 'B5', 'B7', 'A7']],
		['common child (known limitation)', 'disabled', ['A5', 'B5', 'B7', 'A7']],
		['common child (known limitation)', 'removed', ['A5', 'B5', 'B7']],
	] as const)('%s with %s nested provider', async (layout, nestedMode, expected) => {
		const {
			cache,
			table: grid,
			filters: nested,
			ReactRouterPersistProvider: RouterPersist,
		} = createUrlStores(binding, { activeWhen: '/:id' }, { activeWhen: '/:id' })
		const calls: string[] = []
		const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
		let navigate!: ReturnType<typeof useNavigate>

		function RouteReader() {
			const { id = 'missing' } = useParams()
			const page = grid.useSelector((state) => state.page)
			useQuery({
				queryKey: [id, page],
				queryFn: () => {
					calls.push(`${id}${String(page)}`)
					return Promise.resolve(id)
				},
			})
			return (
				<output>
					/{id}?page={page}
				</output>
			)
		}

		function NestedUrlProvider() {
			return (
				<nested.Provider
					id='nested'
					persist={{ url: nestedMode !== 'disabled' }}
				>
					<span>nested provider</span>
				</nested.Provider>
			)
		}

		function CommonChild() {
			const { id } = useParams()
			return (
				<>
					<RouteReader />
					{nestedMode !== 'removed' || id === 'A' ? <NestedUrlProvider /> : null}
				</>
			)
		}

		function Route() {
			navigate = useNavigate()
			const { id } = useParams()
			const reader = <RouteReader key={nestedMode === 'keyed' ? id : 'reader'} />
			const panel = nestedMode !== 'removed' || id === 'A' ? <NestedUrlProvider /> : null
			return (
				<RouterPersist>
					<cache.Provider>
						<grid.Provider id='grid'>
							{layout !== 'siblings' ? (
								<CommonChild />
							) : nestedMode === 'fragment' ? (
								<>
									{reader}
									{panel}
								</>
							) : (
								reader
							)}
							{layout === 'siblings' && nestedMode !== 'fragment' ? panel : null}
						</grid.Provider>
					</cache.Provider>
				</RouterPersist>
			)
		}

		const router = createMemoryRouter([{ path: '/:id', Component: Route }], { initialEntries: ['/A?page=5'] })
		try {
			render(
				<QueryClientProvider client={client}>
					<RouterProvider router={router} />
				</QueryClientProvider>,
			)
			expect(await screen.findByText('/A?page=5')).toBeInTheDocument()
			expect(calls).toEqual(['A5'])
			await act(async () => {
				await navigate('/B?page=7')
			})
			expect(await screen.findByText('/B?page=7')).toBeInTheDocument()
			expect(router.state.location.search).toBe('?page=7')
			expect(calls).toEqual(expected.slice(0, expected.indexOf('B7') + 1))

			await act(async () => {
				await navigate(-1)
			})
			expect(await screen.findByText('/A?page=5')).toBeInTheDocument()
			expect(router.state.location.search).toBe('?page=5')
			expect(calls).toEqual(expected)
		} finally {
			router.dispose()
			client.clear()
		}
	})
})
