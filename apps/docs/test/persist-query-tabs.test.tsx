import { createStoreCache } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { expect, it } from 'vitest'
import { createStore } from 'zustand/vanilla'

it('runs enabled queries only for the selected force-mounted cached tab across Back', async () => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() => createStore<{ page: number }>()(persist(() => ({ page: 1 }), { storage: createSearchParamsStorage() })),
		{ name: 'query-tabs-back' },
	)
	const queryCalls: string[] = []
	const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
	let navigate!: ReturnType<typeof useNavigate>
	let originalAStore: ReturnType<typeof table.getFromCache> | undefined
	function Tab({ id, active }: { id: 'A' | 'B'; active: boolean }) {
		const store = table.useStore()
		const page = table.useSelector((state) => state.page)
		const [local, setLocal] = useState(0)
		if (id === 'A' && !originalAStore) originalAStore = store
		useQuery({
			queryKey: [id, page],
			queryFn: async () => {
				queryCalls.push(`${id}${String(page)}`)
				await Promise.resolve()
				return `${id}${String(page)}`
			},
			enabled: active,
		})
		return (
			<button
				onClick={() => {
					setLocal((value) => value + 1)
				}}
			>
				{id}
				{page} local {local}
			</button>
		)
	}
	function Tabs() {
		navigate = useNavigate()
		const { pathname } = useLocation()
		return (
			<cache.Provider>
				{(['A', 'B'] as const).map((id) => (
					<table.Provider
						key={id}
						id={id}
						persist={{ url: pathname === `/${id}` }}
					>
						<Tab
							id={id}
							active={pathname === `/${id}`}
						/>
					</table.Provider>
				))}
			</cache.Provider>
		)
	}
	render(
		<MemoryRouter initialEntries={['/B?page=5', '/A?page=2']}>
			<QueryClientProvider client={client}>
				<ReactRouterPersistProvider>
					<Tabs />
				</ReactRouterPersistProvider>
			</QueryClientProvider>
		</MemoryRouter>,
	)
	expect(await screen.findByText('A2 local 0')).toBeInTheDocument()
	act(() => {
		screen.getByText('A2 local 0').click()
	})
	expect(screen.getByText('A2 local 1')).toBeInTheDocument()
	await waitFor(() => {
		expect(queryCalls).toEqual(['A2'])
	})
	const aStore = originalAStore
	await act(async () => {
		await navigate(-1)
	})
	expect(await screen.findByText('B5 local 0')).toBeInTheDocument()
	await waitFor(() => {
		expect(queryCalls).toEqual(['A2', 'B5'])
	})
	expect(screen.queryByText('B1 local 0')).toBeNull()
	expect(table.getFromCache({ id: 'A' })).toBe(aStore)
	expect(screen.getByText('A2 local 1')).toBeInTheDocument()
	client.clear()
})
