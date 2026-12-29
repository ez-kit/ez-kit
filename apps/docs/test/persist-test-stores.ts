import { createStoreCache as createValtioCache } from '@ez-kit/va-store'
import { persist as persistProxy, persistControls } from '@ez-kit/va-store/persist'
import * as valtioRouter from '@ez-kit/va-store/persist/url/react-router'
import { createStoreCache as createZustandCache } from '@ez-kit/zu-store'
import { persist as persistStore } from '@ez-kit/zu-store/persist'
import * as zustandRouter from '@ez-kit/zu-store/persist/url/react-router'
import { proxy, useSnapshot } from 'valtio'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import type { SearchParamsStorageOptions } from '@ez-kit/zu-store/persist/url/react-router'

function cached<T>(store: T | undefined): T {
	if (!store) throw new Error('Expected the store to be mounted in the cache')
	return store
}

export function createUrlStores(
	binding: 'zu-store' | 'va-store',
	pageOptions: SearchParamsStorageOptions,
	sortOptions: SearchParamsStorageOptions,
) {
	const { createSearchParamsStorage, ReactRouterPersistProvider } =
		binding === 'va-store' ? valtioRouter : zustandRouter
	const pageConfig = { storage: createSearchParamsStorage(pageOptions) }
	const sortConfig = { storage: createSearchParamsStorage(sortOptions) }
	if (binding === 'va-store') {
		const cache = createValtioCache()
		const table = cache.createCachedStore(() => persistProxy(proxy({ page: 1 }), pageConfig), { name: 'table' })
		const filters = cache.createCachedStore(() => persistProxy(proxy({ sort: 'name' }), sortConfig), {
			name: 'filters',
		})
		return {
			cache,
			table,
			filters,
			ReactRouterPersistProvider,
			useNativePage: () => {
				return useSnapshot(table.useStore()).page
			},
			setPage: (id: string, page: number) => {
				cached(table.getFromCache({ id })).page = page
			},
			setSort: (sort: string) => {
				cached(filters.getFromCache({ id: 'sort' })).sort = sort
			},
			pageStatus: (id = 'A') => persistControls(cached(table.getFromCache({ id }))).status.getState(),
			sortStatus: () => persistControls(cached(filters.getFromCache({ id: 'sort' }))).status.getState(),
		}
	}
	const cache = createZustandCache()
	const table = cache.createCachedStore(
		() => createStore<{ page: number }>()(persistStore(() => ({ page: 1 }), pageConfig)),
		{ name: 'table' },
	)
	const filters = cache.createCachedStore(
		() => createStore<{ sort: string }>()(persistStore(() => ({ sort: 'name' }), sortConfig)),
		{ name: 'filters' },
	)
	return {
		cache,
		table,
		filters,
		ReactRouterPersistProvider,
		useNativePage: () => {
			return useStore(table.useStore(), (state) => state.page)
		},
		setPage: (id: string, page: number) => {
			cached(table.getFromCache({ id })).setState({ page })
		},
		setSort: (sort: string) => {
			cached(filters.getFromCache({ id: 'sort' })).setState({ sort })
		},
		pageStatus: (id = 'A') => cached(table.getFromCache({ id })).persist.status.getState(),
		sortStatus: () => cached(filters.getFromCache({ id: 'sort' })).persist.status.getState(),
	}
}
