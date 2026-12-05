import { createContextStore } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createStore } from 'zustand/vanilla'

import { createMemoryStorage } from '../../persist/memory-storage'

import type { StoredSnapshot } from '@ez-kit/zu-store/persist'

type PanelState = { width: number }

export function createExample() {
	const memory = createMemoryStorage<StoredSnapshot<PanelState>>({ state: { width: 360 } })
	const panel = createContextStore(() =>
		createStore<PanelState>()(persist<PanelState>(() => ({ width: 320 }), { storage: memory.storage })),
	)
	return { memory, panel }
}
