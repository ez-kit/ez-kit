import { serializePersistAddress } from '@ez-kit/store-core'
import { IDBFactory } from 'fake-indexeddb'
import { expect, it } from 'vitest'

import { encodeRecord } from '../record'
import { indexedDbStringAdapter } from '../storage/indexed-db'

import { createJSONStorage } from './json'
import { importLegacySnapshot } from './migration'

it('commits and clears an IndexedDB snapshot by key', async () => {
	const storage = createJSONStorage<{ width: number }>(indexedDbStringAdapter({ factory: new IDBFactory() }))
	const first = storage.bind('first')
	const second = storage.bind('second')
	await first.write({ state: { width: 400 }, version: 1 })
	await second.write({ state: { width: 500 }, version: 1 })
	await first.remove()
	expect(await first.read()).toBeNull()
	expect(await second.read()).toEqual({ state: { width: 500 }, version: 1 })
})

it('validates an explicitly addressed legacy snapshot before importing it', async () => {
	const data = new Map<string, string>()
	const storage = createJSONStorage<{ width: number }>({
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value)
		},
		removeItem: (key) => {
			data.delete(key)
		},
	})
	const address = { store: { path: ['devices'], name: 'panel', id: 'one' }, field: ['width'] }
	const readLegacy = () => ({ v: 0, s: { [serializePersistAddress(address)]: encodeRecord('level-80', 1) } })
	const target = storage.bind('snapshot')
	const options = {
		readLegacy,
		fields: { width: { address, decode: (raw: string) => Number(raw.slice(6)) } },
		target,
		validate: (value: unknown) => {
			if (typeof value !== 'object' || value === null || !('width' in value) || typeof value.width !== 'number')
				throw new TypeError('Invalid width')
			return { width: value.width }
		},
		version: 2,
	}
	await expect(
		importLegacySnapshot({
			...options,
			validate() {
				throw new Error('validation failed')
			},
		}),
	).rejects.toThrow('validation failed')
	expect(await target.read()).toBeNull()
	await expect(importLegacySnapshot(options)).resolves.toBe('imported')
	expect(await target.read()).toEqual({ state: { width: 80 }, version: 2 })
	await expect(importLegacySnapshot(options)).resolves.toBe('exists')
})
