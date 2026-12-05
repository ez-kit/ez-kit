import { createContextStore } from '@ez-kit/zu-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/zu-store/persist'
import { createStore } from 'zustand/vanilla'

export type Preferences = { theme: 'light' | 'dark'; draft: string }

export const preferences = createContextStore(() =>
	createStore<Preferences>()(
		persist<Preferences>(() => ({ theme: 'light', draft: '' }), {
			name: 'ez-kit-guide-zu-store-fields',
			storage: createJSONStorage(localStorageAdapter()),
			partialize: ({ theme }) => ({ theme }),
		}),
	),
)
