import { createJSONStorage, localStorageAdapter } from '@ez-kit/zu-store/persist'

import type { PersistBinding } from '@ez-kit/zu-store/persist'

export function createDemoSource() {
	const storage = createJSONStorage<{ width: number }>(localStorageAdapter()).bind('ez-kit-guide-zu-store-snapshot')
	let delayNextRead = false
	let failWrites = false
	const adapter: PersistBinding<{ width: number }> = {
		...storage,
		async read() {
			const snapshot = await storage.read()
			if (delayNextRead) {
				delayNextRead = false
				await new Promise<void>((resolve) => setTimeout(resolve, 2500))
			}
			return snapshot
		},
		async write(value, origin) {
			if (failWrites) throw new Error('Server rejected the write')
			await storage.write(value, origin)
		},
	}
	return {
		adapter,
		delayRead: () => {
			delayNextRead = true
		},
		setFailWrites: (value: boolean) => {
			failWrites = value
		},
	}
}
