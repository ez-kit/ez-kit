import { act, render, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { createMemoryRouter, RouterProvider, useBlocker, useNavigate } from 'react-router'
import { expect, it } from 'vitest'

import { createUrlStores } from './persist-test-stores'

it.each(['zu-store', 'va-store'] as const)(
	'%s leaves a dispatched blocked write pending when its local owner changes',
	async (binding) => {
		for (const switchMode of ['to B', 'ABA'] as const) {
			const { cache, table, filters, ReactRouterPersistProvider, setPage, pageStatus } = createUrlStores(
				binding,
				{ restoreBehavior: 'store' },
				{ restoreBehavior: 'store' },
			)
			let selectTab!: (tab: 'A' | 'B') => void
			let blocker!: ReturnType<typeof useBlocker>

			function Route() {
				const [tab, setTab] = useState<'A' | 'B'>('A')
				selectTab = setTab

				blocker = useBlocker(({ nextLocation }) => nextLocation.search.includes('page=9'))
				return (
					<ReactRouterPersistProvider>
						<cache.Provider>
							{(['A', 'B'] as const).map((id) => (
								<table.Provider
									key={id}
									id={id}
									persist={{ url: tab === id }}
								>
									{null}
								</table.Provider>
							))}
							<filters.Provider id='sort'>{null}</filters.Provider>
						</cache.Provider>
					</ReactRouterPersistProvider>
				)
			}
			const router = createMemoryRouter([{ path: '/:tab', Component: Route }], {
				initialEntries: ['/A?page=5'],
			})
			const ui = render(<RouterProvider router={router} />)
			try {
				await waitFor(() => {
					expect(table.getFromCache({ id: 'B' })).toBeDefined()
				})
				act(() => {
					setPage('A', 9)
				})
				await waitFor(() => {
					expect(blocker.state).toBe('blocked')
					expect(pageStatus()).toMatchObject({ write: 'pending', dirty: true })
				})

				act(() => {
					selectTab('B')
				})
				if (switchMode === 'ABA')
					act(() => {
						selectTab('A')
					})
				await waitFor(() => {
					expect(blocker.state).toBe('blocked')
				})
				expect(router.state.location.search).toBe('?page=5')
				expect(blocker.location?.search).toBe('?page=9')
			} finally {
				ui.unmount()
				router.dispose()
			}
		}
	},
)

it.each(['zu-store', 'va-store'] as const)(
	'%s keeps an external blocked navigation when a local URL owner changes',
	async (binding) => {
		const { cache, table, ReactRouterPersistProvider } = createUrlStores(
			binding,
			{ restoreBehavior: 'store' },
			{ restoreBehavior: 'store' },
		)
		let selectTab!: (tab: 'A' | 'B') => void
		let navigate!: ReturnType<typeof useNavigate>
		let blocker!: ReturnType<typeof useBlocker>
		function Route() {
			const [tab, setTab] = useState<'A' | 'B'>('A')
			selectTab = setTab
			navigate = useNavigate()
			blocker = useBlocker(({ nextLocation }) => nextLocation.pathname === '/external')
			return (
				<ReactRouterPersistProvider>
					<cache.Provider>
						{(['A', 'B'] as const).map((id) => (
							<table.Provider
								key={id}
								id={id}
								persist={{ url: tab === id }}
							>
								{null}
							</table.Provider>
						))}
					</cache.Provider>
				</ReactRouterPersistProvider>
			)
		}
		const router = createMemoryRouter([{ path: '*', Component: Route }], {
			initialEntries: ['/A?page=5'],
		})
		const ui = render(<RouterProvider router={router} />)
		try {
			await waitFor(() => {
				expect(table.getFromCache({ id: 'B' })).toBeDefined()
			})
			await act(async () => {
				await navigate('/external')
			})
			await waitFor(() => {
				expect(blocker.state).toBe('blocked')
			})
			act(() => {
				selectTab('B')
			})
			await waitFor(() => {
				expect(blocker.state).toBe('blocked')
			})
			expect(router.state.location.pathname).toBe('/A')
			expect(blocker.location?.pathname).toBe('/external')
		} finally {
			ui.unmount()
			router.dispose()
		}
	},
)
