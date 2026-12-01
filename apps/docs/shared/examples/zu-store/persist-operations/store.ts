import { createContextStore } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createStore } from 'zustand/vanilla'

import type { PersistBinding } from '@ez-kit/zu-store/persist'

export function createPanel(storage: PersistBinding<{ width: number }>) {
	const options = { storage, restore: { timeoutMs: 1500 } }
	return createContextStore(() => createStore<{ width: number }>()(persist(() => ({ width: 320 }), options)))
}
