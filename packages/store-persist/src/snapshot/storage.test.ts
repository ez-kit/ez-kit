import { afterEach, expect, it, vi } from 'vitest'

import { createJSONStorage } from './json'
import { localStorageAdapter, sessionStorageAdapter } from './web-storage'

afterEach(() => {
	localStorage.clear()
	sessionStorage.clear()
})

it('shares same-page writes, observes cross-tab storage events, and ignores other keys and storage areas', async () => {
	const local = localStorageAdapter()
	const session = sessionStorageAdapter()
	const settings = createJSONStorage<{ width: number }>(local).bind('prefs')
	const changed = vi.fn()
	const stop = settings.subscribe?.(changed)

	try {
		const other = createJSONStorage<{ width: number }>(localStorageAdapter()).bind('prefs')
		const origin = Symbol('writer')
		await other.write({ state: { width: 720 } }, origin)
		expect(changed).toHaveBeenLastCalledWith(origin)
		await session.setItem('prefs', 'other storage')
		await local.setItem('other', 'other key')
		expect(changed).toHaveBeenCalledOnce()

		const next = '{"state":{"width":840}}'
		localStorage.setItem('prefs', next)
		window.dispatchEvent(new StorageEvent('storage', { key: 'prefs', newValue: next, storageArea: localStorage }))
		expect(await settings.read()).toEqual({ state: { width: 840 } })
		expect(changed).toHaveBeenCalledTimes(2)
	} finally {
		stop?.()
	}
})
