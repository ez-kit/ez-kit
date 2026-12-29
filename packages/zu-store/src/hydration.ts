import type { StoreApi } from 'zustand/vanilla'

// Hydration must see the same request snapshot even if a sibling has already edited the
// live store. Keep Zustand's getInitialState intact for resets and non-URL stores.
type ReadApi = Pick<StoreApi<unknown>, 'getState' | 'getInitialState' | 'subscribe'>
export const hydrationViews = new WeakMap<object, ReadApi>()
