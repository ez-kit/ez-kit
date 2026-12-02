import { createContextStore } from '@ez-kit/zu-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage } from '@ez-kit/zu-store/persist/url/react-router'
import { createStore } from 'zustand/vanilla'

type ListState = { q: string; density: 'comfortable' | 'compact' }

export const listStore = createContextStore(() =>
	createStore<ListState>()(
		persist<ListState>(
			() => ({ q: '', density: 'comfortable' }),
			[
				{
					name: 'ez-kit-guide-zu-store-combined-snapshot',
					source: 'localStorage',
					storage: createJSONStorage(localStorageAdapter()),
					partialize: ({ density }) => ({ density }),
				},
				{ storage: createSearchParamsStorage(), partialize: ({ q }) => ({ q }) },
			],
		),
	),
)
