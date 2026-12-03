import { createContextStore } from '@ez-kit/va-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/va-store/persist'
import { proxy } from 'valtio'

export type Preferences = { theme: 'light' | 'dark'; draft: string }

export const preferences = createContextStore(() =>
	persist(proxy<Preferences>({ theme: 'light', draft: '' }), {
		name: 'ez-kit-guide-va-store-fields',
		storage: createJSONStorage(localStorageAdapter()),
		partialize: ({ theme }) => ({ theme }),
	}),
)
