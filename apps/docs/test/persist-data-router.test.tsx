import { createStoreCache } from '@ez-kit/va-store'
import { persist } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/va-store/persist/url/react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import {
	createMemoryRouter,
	Outlet,
	RouterProvider,
	useLoaderData,
	useMatches,
	useNavigate,
	useParams,
} from 'react-router'
import { proxy } from 'valtio'
import { expect, it } from 'vitest'

it.each(['loader', 'matches', 'nested params'] as const)(
	'publishes the %s destination after URL reconciliation',
	async (reader) => {
		const cache = createStoreCache()
		const route = cache.createCachedStore(
			() => persist(proxy({ page: 1 }), { storage: createSearchParamsStorage({ activeWhen: '/:id' }) }),
			{ name: `data-router-${reader}` },
		)
		const filters = cache.createCachedStore(
			() => persist(proxy({ sort: 'name' }), { storage: createSearchParamsStorage({ activeWhen: '/:id' }) }),
			{ name: 'outer-filters' },
		)
		const calls: string[] = []
		const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
		let navigate!: ReturnType<typeof useNavigate>

		function RouteQuery() {
			const data = useLoaderData<string>()
			const matches = useMatches()
			const params = useParams()
			const id = String(reader === 'loader' ? data : reader === 'matches' ? matches[0]?.params.id : params.id)
			const page = route.useSelector((state) => state.page)
			useQuery({
				queryKey: [id, page],
				queryFn: () => {
					calls.push(`${id}${String(page)}`)
					return Promise.resolve(`${id}${String(page)}`)
				},
			})
			return (
				<output>
					{id}
					{String(page)}
				</output>
			)
		}

		function Shell() {
			navigate = useNavigate()
			const grid = (
				<route.Provider id='route'>
					<Outlet />
				</route.Provider>
			)
			return (
				<ReactRouterPersistProvider>
					<cache.Provider>
						{reader === 'nested params' ? <filters.Provider id='filters'>{grid}</filters.Provider> : grid}
					</cache.Provider>
				</ReactRouterPersistProvider>
			)
		}

		const router = createMemoryRouter(
			[
				{
					path: '/:id',
					Component: Shell,
					HydrateFallback: () => null,
					children: [{ index: true, loader: ({ params }) => params.id, Component: RouteQuery }],
				},
			],
			{ initialEntries: ['/A?page=5'] },
		)
		const ui = render(
			<QueryClientProvider client={client}>
				<RouterProvider router={router} />
			</QueryClientProvider>,
		)
		try {
			expect(await screen.findByText('A5')).toBeInTheDocument()
			await waitFor(() => {
				expect(calls).toEqual(['A5'])
			})
			await act(async () => {
				await navigate('/B?page=7')
			})
			expect(await screen.findByText('B7')).toBeInTheDocument()
			await waitFor(() => {
				expect(calls).toEqual(['A5', 'B7'])
			})
			await act(async () => {
				await navigate(-1)
			})
			expect(await screen.findByText('A5')).toBeInTheDocument()
			await act(async () => {
				await navigate(1)
			})
			expect(await screen.findByText('B7')).toBeInTheDocument()
			await waitFor(() => {
				expect(calls).toEqual(['A5', 'B7'])
			})
			expect(calls).not.toContain('A7')
			expect(calls).not.toContain('B5')
		} finally {
			ui.unmount()
			client.clear()
			router.dispose()
		}
	},
)
