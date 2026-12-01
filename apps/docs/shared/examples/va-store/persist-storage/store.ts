import { createContextStore } from '@ez-kit/va-store'
import { persist } from '@ez-kit/va-store/persist'
import { proxy } from 'valtio'

import type { SnapshotStorage } from '@ez-kit/va-store/persist'

type Preferences = { theme: 'light' | 'dark'; fontScale: number }

export function createPreferences(name: string, storage: SnapshotStorage<Preferences>) {
	return createContextStore(() => persist(proxy<Preferences>({ theme: 'light', fontScale: 1 }), { name, storage }))
}
