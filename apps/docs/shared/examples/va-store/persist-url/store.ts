import { createContextStore } from '@ez-kit/va-store'
import { persist } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage } from '@ez-kit/va-store/persist/url/react-router'
import { proxy } from 'valtio'

type Filters = { q: string; page: number }

export const filters = createContextStore(() =>
	persist<Filters>(proxy<Filters>({ q: '', page: 1 }), {
		storage: createSearchParamsStorage(),
		partialize: ({ q, page }) => ({ q, page }),
	}),
)
