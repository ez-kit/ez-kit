import { describe, expect, it } from 'vitest'

import { deserializeStoreId, isWithinScope, serializeStoreId } from './store-id'

describe('store identities', () => {
	it('round-trips arbitrary path/name/id segments without separator collisions', () => {
		const addresses = [
			{ path: ['a/b', '', '.'], name: 'panel.workspace', id: '[]/"' },
			{ path: ['a', 'b', '', '.'], name: 'panel.workspace', id: '[]/"' },
		]
		const keys = addresses.map(serializeStoreId)
		expect(new Set(keys).size).toBe(addresses.length)
		for (const [index, address] of addresses.entries()) {
			expect(deserializeStoreId(keys[index] ?? '')).toEqual(address)
		}
	})

	it('includes the scope itself and descendants but excludes similarly named siblings', () => {
		expect(isWithinScope(['devices'], ['devices'])).toBe(true)
		expect(isWithinScope(['devices', 'details'], ['devices'])).toBe(true)
		expect(isWithinScope(['devices-old'], ['devices'])).toBe(false)
		expect(isWithinScope(['a/b'], ['a', 'b'])).toBe(false)
		expect(isWithinScope(['devices'], [])).toBe(true)
	})
})
