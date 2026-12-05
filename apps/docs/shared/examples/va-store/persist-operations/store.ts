import { createContextStore } from '@ez-kit/va-store'
import { persist } from '@ez-kit/va-store/persist'
import { proxy } from 'valtio'

import type { PersistBinding } from '@ez-kit/va-store/persist'

export function createPanel(storage: PersistBinding<{ width: number }>) {
	const options = { storage, restore: { timeoutMs: 1500 } }
	return createContextStore(() => persist(proxy({ width: 320 }), options))
}
