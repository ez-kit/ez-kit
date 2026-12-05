import { type ReactElement, type ReactNode } from 'react'

import type { StoreCache } from '../store-cache'

export type StoreProviderProps = {
	cache?: StoreCache
	children: ReactNode
}

export function StoreProvider({ cache, children }: StoreProviderProps): ReactElement {
	return cache ? <cache.Provider>{children}</cache.Provider> : <>{children}</>
}
