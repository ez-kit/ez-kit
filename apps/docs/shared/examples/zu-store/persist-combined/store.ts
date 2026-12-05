import { createContextStore } from '@ez-kit/zu-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage } from '@ez-kit/zu-store/persist/url/react-router'
import { createStore } from 'zustand/vanilla'

type Column = 'product' | 'category'
type ListState = { q: string; columnOrder: Column[] }

export const listStore = createContextStore(() =>
	createStore<ListState>()(
		persist<ListState>(
			() => ({ q: '', columnOrder: ['product', 'category'] }),
			[
				{ storage: createSearchParamsStorage(), partialize: ({ q }) => ({ q }) },
				{
					name: 'ez-kit-guide-zu-store-combined-snapshot',
					storage: createJSONStorage(localStorageAdapter()),
					partialize: ({ columnOrder }) => ({ columnOrder }),
				},
			],
		),
	),
)
