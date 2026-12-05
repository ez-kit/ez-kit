import { createContextStore } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createStore } from 'zustand/vanilla'

import type { SnapshotStorage } from '@ez-kit/zu-store/persist'

type Preferences = { theme: 'light' | 'dark'; fontScale: number }

export function createPreferences(name: string, storage: SnapshotStorage<Preferences>) {
	return createContextStore(() =>
		createStore<Preferences>()(persist((): Preferences => ({ theme: 'light', fontScale: 1 }), { name, storage })),
	)
}
