import { createContextStore } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage } from '@ez-kit/zu-store/persist/url/react-router'
import { createStore } from 'zustand/vanilla'

type Filters = { q: string; page: number }

export const filters = createContextStore(() =>
	createStore<Filters>()(
		persist<Filters>(() => ({ q: '', page: 1 }), {
			storage: createSearchParamsStorage(),
			partialize: ({ q, page }) => ({ q, page }),
		}),
	),
)
