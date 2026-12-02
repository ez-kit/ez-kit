import { createContextStore } from '@ez-kit/zu-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/zu-store/persist'
import { createStore } from 'zustand/vanilla'

type ListState = { q: string; density: 'comfortable' | 'compact' }

const storage = createJSONStorage(localStorageAdapter())
export const listStore = createContextStore(() =>
	createStore<ListState>()(
		persist((): ListState => ({ q: '', density: 'comfortable' }), {
			name: 'ez-kit-guide-zu-store-combined-snapshot',
			source: 'localStorage',
			storage,
			partialize: ({ density }) => ({ density }),
		}),
	),
)
