import { act, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { createMemoryRouter, redirect, RouterProvider, useBlocker } from 'react-router'
import { describe, expect, it } from 'vitest'

import { createUrlStores } from './persist-test-stores'

function setup(
	binding: 'zu-store' | 'va-store',
	mode: 'slow' | 'block' | 'redirect',
	pageHistory: 'replace' | 'push' = 'push',
	history: 'replace' | 'push' = 'replace',
) {
	const stores = createUrlStores(binding, { restoreBehavior: 'store', history: pageHistory }, { history })
	const { cache, table, filters, ReactRouterPersistProvider } = stores
	let selectTab!: (tab: 'A' | 'B') => void
	let releaseLoader!: () => void
	let currentBlocker: ReturnType<typeof useBlocker> | undefined
	const pageNineGate = new Promise<null>((resolve) => {
		releaseLoader = () => {
			resolve(null)
		}
	})
	function Tab({ id, active }: { id: 'A' | 'B'; active: boolean }) {
		return (
			<output data-testid={active ? 'active-tab' : 'inactive-tab'}>
				{id}={table.useSelector((state) => state.page)}
			</output>
		)
	}

	function Sort() {
		return <output>sort={filters.useSelector((state) => state.sort)}</output>
	}

	function Shell() {
		currentBlocker = useBlocker(({ nextLocation }) => mode === 'block' && nextLocation.search.includes('page=9'))
		const [activeTab, setActiveTab] = useState<'A' | 'B'>('A')
		selectTab = setActiveTab
		return (
			<ReactRouterPersistProvider>
				<cache.Provider>
					{(['A', 'B'] as const).map((id) => (
						<table.Provider
							key={id}
							id={id}
							persist={{ url: id === activeTab }}
						>
							<Tab
								id={id}
								active={id === activeTab}
							/>
						</table.Provider>
					))}
					<filters.Provider id='sort'>
						<Sort />
					</filters.Provider>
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
				loader: ({ request }) => {
					const page = new URL(request.url).searchParams.get('page')
					if (page === '9' && mode === 'redirect') return redirect('/A?page=5')
					if (page === '9' && mode === 'slow') return pageNineGate
					return null
				},
			},
		],
		{ initialEntries: ['/A?page=4', '/A?page=5'] },
	)
	const view = render(<RouterProvider router={router} />)

	return {
		releaseLoader,
		router,
		select: (tab: 'A' | 'B') => {
			act(() => {
				selectTab(tab)
			})
		},
		ready: () =>
			waitFor(() => {
				expect(table.getFromCache({ id: 'A' })).toBeDefined()
				expect(table.getFromCache({ id: 'B' })).toBeDefined()
				expect(filters.getFromCache({ id: 'sort' })).toBeDefined()
			}),
		setPage: stores.setPage,
		setSort: stores.setSort,
		pageStatus: stores.pageStatus,
		sortStatus: stores.sortStatus,
		blocker: () => currentBlocker,
		view,
	}
}

const clean = { write: 'idle', dirty: false, error: null }

describe.each(['zu-store', 'va-store'] as const)('%s URL navigation', (binding) => {
	it.each([
		['push', 'replace'],
		['replace', 'push'],
		['replace', 'replace'],
	] as const)('combines a pending %s with a sibling %s', async (pageHistory, sortHistory) => {
		const app = setup(binding, 'slow', pageHistory, sortHistory)
		const push = pageHistory === 'push' || sortHistory === 'push'
		try {
			await app.ready()
			act(() => {
				app.setPage('A', 9)
			})
			await waitFor(() => {
				expect(app.router.state.navigation.location?.search).toBe('?page=9')
			})
			act(() => {
				app.setSort('new')
			})
			await waitFor(() => {
				expect(app.router.state.navigation.location?.search).toBe('?page=9&sort=new')
			})
			expect(app.pageStatus()).toMatchObject({ write: 'pending', dirty: true })
			expect(app.sortStatus()).toMatchObject({ write: 'pending', dirty: true })
			act(() => {
				app.releaseLoader()
			})
			await waitFor(() => {
				expect(app.router.state.location.search).toBe('?page=9&sort=new')
				expect(app.pageStatus()).toMatchObject(clean)
				expect(app.sortStatus()).toMatchObject(clean)
			})
			expect(app.router.state.historyAction).toBe(push ? 'PUSH' : 'REPLACE')
			await act(async () => {
				await app.router.navigate(-1)
			})
			expect(app.router.state.location.search).toBe(push ? '?page=5' : '?page=4')
			expect(screen.getByTestId('active-tab')).toHaveTextContent(push ? 'A=5' : 'A=4')
			expect(screen.getByText('sort=name')).toBeInTheDocument()
			await act(async () => {
				await app.router.navigate(1)
			})
			expect(app.router.state.location.search).toBe('?page=9&sort=new')
			expect(screen.getByTestId('active-tab')).toHaveTextContent('A=9')
			expect(screen.getByText('sort=new')).toBeInTheDocument()
		} finally {
			app.view.unmount()
			app.router.dispose()
		}
	})

	it.each(['reset', 'proceed', 'merge'] as const)(
		'waits for the application blocker decision (%s)',
		async (decision) => {
			const app = setup(binding, 'block')
			try {
				await app.ready()
				act(() => {
					app.setPage('A', 9)
				})
				await waitFor(() => {
					expect(app.blocker()?.state).toBe('blocked')
				})
				expect(app.pageStatus()).toMatchObject({ write: 'pending', dirty: true })
				if (decision === 'merge') {
					act(() => {
						app.setSort('new')
					})
					await waitFor(() => {
						expect(app.blocker()?.location?.search).toBe('?page=9&sort=new')
					})
					expect(app.sortStatus()).toMatchObject({ write: 'pending', dirty: true })
				}
				act(() => {
					if (decision === 'reset') app.blocker()?.reset?.()
					else app.blocker()?.proceed?.()
				})
				await waitFor(() => {
					expect(app.pageStatus()).toMatchObject(decision === 'reset' ? { write: 'error', dirty: true } : clean)
					expect(app.sortStatus()).toMatchObject(clean)
				})
				expect(app.router.state.location.search).toBe(
					decision === 'reset' ? '?page=5' : decision === 'merge' ? '?page=9&sort=new' : '?page=9',
				)
			} finally {
				app.view.unmount()
				app.router.dispose()
			}
		},
	)

	it('keeps an unconfirmed edit dirty after redirect to the original query', async () => {
		const app = setup(binding, 'redirect')
		try {
			await app.ready()
			act(() => {
				app.setPage('A', 9)
			})
			await waitFor(() => {
				expect(app.pageStatus()).toMatchObject({ write: 'error', dirty: true })
			})
			expect(app.router.state.location.search).toBe('?page=5')
			expect(screen.getByTestId('active-tab')).toHaveTextContent('A=9')
		} finally {
			app.view.unmount()
			app.router.dispose()
		}
	})

	it('leaves a dispatched loader alone across A → B → A and accepts a fresh edit', async () => {
		const app = setup(binding, 'slow')
		try {
			await app.ready()
			act(() => {
				app.setPage('A', 9)
			})
			await waitFor(() => {
				expect(app.router.state.navigation.location?.search).toBe('?page=9')
			})
			app.select('B')
			app.select('A')
			expect(app.router.state.navigation.location?.search).toBe('?page=9')
			expect(screen.getByTestId('active-tab')).toHaveTextContent('A=5')
			act(() => {
				app.releaseLoader()
			})
			await waitFor(() => {
				expect(app.router.state.location.search).toBe('?page=9')
			})
			act(() => {
				app.setPage('A', 6)
			})
			await waitFor(() => {
				expect(app.router.state.location.search).toBe('?page=6')
				expect(app.pageStatus()).toMatchObject(clean)
			})
		} finally {
			app.view.unmount()
			app.router.dispose()
		}
	})
})
