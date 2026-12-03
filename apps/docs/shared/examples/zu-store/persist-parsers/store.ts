import { createContextStore } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { z } from 'zod'
import { createStore } from 'zustand/vanilla'

import { createMemoryStorage } from '../../persist/memory-storage'

import type { StoredSnapshot } from '@ez-kit/zu-store/persist'

const settingsSchema = z.object({ fontScale: z.number().min(0.5).max(3) })
const legacySchema = z.object({ fontPercent: z.number() })
type Settings = z.infer<typeof settingsSchema>

export function createExample() {
	const memory = createMemoryStorage<StoredSnapshot<object>>(null)
	const settings = createContextStore(() =>
		createStore<Settings>()(
			persist<Settings>(() => ({ fontScale: 1 }), {
				storage: memory.storage,
				version: 1,
				migrate: (value) => ({ fontScale: legacySchema.parse(value).fontPercent / 100 }),
				validate: (value) => settingsSchema.parse(value),
			}),
		),
	)
	return { settings, memory }
}
