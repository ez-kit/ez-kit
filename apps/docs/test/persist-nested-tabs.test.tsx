import { createStoreCache } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation, useNavigate, useParams } from 'react-router'
import { expect, it } from 'vitest'
import { createStore } from 'zustand/vanilla'

it('keeps nested shared-pattern tab pages in their caches', async () => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() =>
			createStore<{ page: number }>()(
				persist(() => ({ page: 1 }), {
					storage: createSearchParamsStorage({ restoreBehavior: 'store', activeWhen: '/:id' }),
				}),
			),
		{ name: 'nested-shared-pattern-tabs' },
	)
	const outer = cache.createCachedStore(
		() =>
			createStore<{ sort: string }>()(
				persist(() => ({ sort: 'name' }), {
					storage: createSearchParamsStorage({ activeWhen: '/:id' }),
				}),
			),
		{ name: 'nested-shared-pattern-sort' },
	)
	const calls: string[] = []
	const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
	let navigate!: ReturnType<typeof useNavigate>

	function Tab({ id, active }: { id: 'A' | 'B'; active: boolean }) {
		const page = table.useSelector((state) => state.page)
		useQuery({
			queryKey: [id, page],
			queryFn: () => {
				calls.push(`${id}${String(page)}`)
				return Promise.resolve(`${id}${String(page)}`)
			},
			enabled: active,
		})
		return (
			<output>
				{id}
				{page}
			</output>
		)
	}

	function Shell() {
		navigate = useNavigate()
		const { id } = useParams()
		const { pathname } = useLocation()
		return (
			<ReactRouterPersistProvider>
				<cache.Provider>
					<outer.Provider id='outer'>
						{(['A', 'B'] as const).map((tab) => (
							<table.Provider
								key={tab}
								id={tab}
								persist={{ url: id === tab }}
							>
								<Tab
									id={tab}
									active={pathname === `/${tab}`}
								/>
							</table.Provider>
						))}
					</outer.Provider>
				</cache.Provider>
			</ReactRouterPersistProvider>
		)
	}

	const router = createMemoryRouter([{ path: '/:id', Component: Shell }], { initialEntries: ['/A?page=5'] })
	try {
		render(
			<QueryClientProvider client={client}>
				<RouterProvider router={router} />
			</QueryClientProvider>,
		)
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
			await navigate('/A')
		})
		expect(await screen.findByText('A5')).toBeInTheDocument()
		await waitFor(() => {
			expect(router.state.location.search).toBe('?page=5')
		})
		expect(table.getFromCache({ id: 'A' })?.getState().page).toBe(5)
		expect(table.getFromCache({ id: 'B' })?.getState().page).toBe(7)
		expect(calls).toEqual(['A5', 'B7'])
	} finally {
		client.clear()
		router.dispose()
	}
})
