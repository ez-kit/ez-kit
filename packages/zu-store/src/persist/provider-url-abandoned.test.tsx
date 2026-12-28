import { render, screen } from '@testing-library/react'
import { StrictMode, Suspense, useLayoutEffect } from 'react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { createStore } from 'zustand/vanilla'

import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist } from './index'

it('does not let an abandoned enabled URL candidate seed a disabled cached Provider', () => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() => createStore<{ page: number }>()(persist(() => ({ page: 1 }), { storage: createSearchParamsStorage() })),
		{ name: 'abandoned-url-seed' },
	)
	const never = new Promise<never>(() => {})
	function Child({ suspend }: { suspend: boolean }) {
		const page = table.useSelector((state) => state.page)
		// Suspense discards this enabled provider render before it can commit.
		// eslint-disable-next-line @typescript-eslint/only-throw-error
		if (suspend) throw never
		return <span>page:{page}</span>
	}
	function App({ active }: { active: boolean }) {
		return (
			<MemoryRouter initialEntries={['/?page=9']}>
				<ReactRouterPersistProvider>
					<cache.Provider>
						<Suspense fallback={<span>waiting</span>}>
							<table.Provider
								id='main'
								persist={{ url: active }}
							>
								<Child suspend={active} />
							</table.Provider>
						</Suspense>
					</cache.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>
		)
	}
	const { rerender } = render(<App active />)
	expect(screen.getByText('waiting')).toBeInTheDocument()
	rerender(<App active={false} />)
	expect(screen.getByText('page:1')).toBeInTheDocument()
	expect(screen.queryByText('page:9')).toBeNull()
})

it.each([true, false])('shares a committed cache address across mixed URL observers, first active = %s', (first) => {
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() => createStore<{ page: number }>()(persist(() => ({ page: 1 }), { storage: createSearchParamsStorage() })),
		{ name: 'shared' },
	)
	const handles = new Set<object>()
	function Child() {
		const store = table.useStore()
		useLayoutEffect(() => {
			handles.add(store)
		}, [store])
		return <span>{table.useSelector((state) => state.page)}</span>
	}
	render(
		<StrictMode>
			<MemoryRouter initialEntries={['/?page=5']}>
				<ReactRouterPersistProvider>
					<cache.Provider>
						{[first, !first].map((active) => (
							<table.Provider
								key={String(active)}
								id='same'
								persist={{ url: active }}
							>
								<Child />
							</table.Provider>
						))}
					</cache.Provider>
				</ReactRouterPersistProvider>
			</MemoryRouter>
		</StrictMode>,
	)
	expect(screen.getAllByText('5')).toHaveLength(2)
	expect(handles.size).toBe(1)
})
