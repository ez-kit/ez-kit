import { createContextStore } from '@ez-kit/va-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/va-store/persist'
import { proxy } from 'valtio'

type ListState = { q: string; density: 'comfortable' | 'compact' }

const storage = createJSONStorage(localStorageAdapter())
export const listStore = createContextStore(() =>
	persist(proxy<ListState>({ q: '', density: 'comfortable' }), {
		name: 'ez-kit-guide-va-store-combined-snapshot',
		source: 'localStorage',
		storage,
		partialize: ({ density }) => ({ density }),
	}),
)
