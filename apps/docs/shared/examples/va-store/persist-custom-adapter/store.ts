import { createContextStore } from '@ez-kit/va-store'
import { persist } from '@ez-kit/va-store/persist'
import { proxy } from 'valtio'

import { createMemoryStorage } from '../../persist/memory-storage'

import type { StoredSnapshot } from '@ez-kit/va-store/persist'

type PanelState = { width: number }

export function createExample() {
	const memory = createMemoryStorage<StoredSnapshot<PanelState>>({ state: { width: 360 } })
	const panel = createContextStore(() => persist(proxy<PanelState>({ width: 320 }), { storage: memory.storage }))
	return { memory, panel }
}
