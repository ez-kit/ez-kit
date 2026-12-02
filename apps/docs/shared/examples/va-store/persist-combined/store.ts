import { createContextStore } from '@ez-kit/va-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage } from '@ez-kit/va-store/persist/url/react-router'
import { proxy } from 'valtio'

type ListState = { q: string; density: 'comfortable' | 'compact' }

export const listStore = createContextStore(() =>
	persist<ListState>(proxy<ListState>({ q: '', density: 'comfortable' }), [
		{
			name: 'ez-kit-guide-va-store-combined-snapshot',
			source: 'localStorage',
			storage: createJSONStorage(localStorageAdapter()),
			partialize: ({ density }) => ({ density }),
		},
		{ storage: createSearchParamsStorage(), partialize: ({ q }) => ({ q }) },
	]),
)
