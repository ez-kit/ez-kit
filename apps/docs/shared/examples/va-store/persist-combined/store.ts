import { createContextStore } from '@ez-kit/va-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage } from '@ez-kit/va-store/persist/url/react-router'
import { proxy } from 'valtio'

type Column = 'product' | 'category'
type ListState = { q: string; columnOrder: Column[] }

export const listStore = createContextStore(() =>
	persist<ListState>(proxy<ListState>({ q: '', columnOrder: ['product', 'category'] }), [
		{ storage: createSearchParamsStorage(), partialize: ({ q }) => ({ q }) },
		{
			name: 'ez-kit-guide-va-store-combined-snapshot',
			storage: createJSONStorage(localStorageAdapter()),
			partialize: ({ columnOrder }) => ({ columnOrder }),
		},
	]),
)
