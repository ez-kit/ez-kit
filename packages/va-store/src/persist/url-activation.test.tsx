import { act } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { proxy, useSnapshot as useValtioSnapshot } from 'valtio'
import { expect, it, vi } from 'vitest'

import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist } from './index'

it('restores all cached readers before activation effects run', () => {
	const cache = createStoreCache()
	const merge = vi.fn((value: { page: number }) => value)
	const table = cache.createCachedStore(
		() =>
			persist(proxy({ page: 1 }), {
				storage: createSearchParamsStorage(),
				merge,
			}),
		{ name: 'url-activation' },
	)
	const committedReads: number[][] = []
	function Child({ active }: { active: boolean }) {
		const selected = table.useSelector((snapshot) => snapshot.page)
		const raw = table.useStore()
		const native = useValtioSnapshot(raw).page
		const fromCache = table.useFromCache({ id: 'main' }, (snapshot) => snapshot?.page ?? -1)
		useLayoutEffect(() => {
			if (active) committedReads.push([selected, native, fromCache])
			if (active && raw.page === 7) raw.page = 8
		}, [active, fromCache, native, raw, selected])
		return <span>{selected}</span>
	}
	function App({ active }: { active: boolean }) {
		return (
			<MemoryRouter initialEntries={['/?page=7']}>
				<ReactRouterPersistProvider>
					<cache.Provider>
						<table.Provider
							id='main'
							persist={{ url: active }}
						>
							<Child active={active} />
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
	expect(container.textContent).toBe('1')
	expect(merge).not.toHaveBeenCalled()

	act(() => {
		root.render(<App active />)
	})
	expect(committedReads[0]).toEqual([7, 7, 7])
	expect(table.getFromCache({ id: 'main' })?.page).toBe(8)
	expect(container.textContent).toBe('8')
	expect(merge).toHaveBeenCalledTimes(1)

	act(() => {
		root.unmount()
	})
})
