import { isPromiseLike } from '../async-value'

import { storageIdentities } from './storage'

import type { SnapshotStorage, StoredSnapshot, StringStorage } from './storage'

type JsonOptions = {
	replacer?: (key: string, value: unknown) => unknown
	reviver?: (key: string, value: unknown) => unknown
}

export function createJSONStorage<T extends object = object>(
	storage: StringStorage,
	options: JsonOptions = {},
): SnapshotStorage<T> {
	function parse(raw: string | null): StoredSnapshot<T> | null {
		if (raw === null) return null
		const value: unknown = JSON.parse(raw, options.reviver)
		if (value === null || typeof value !== 'object' || !('state' in value))
			throw new TypeError('Invalid persistence snapshot')
		return value as StoredSnapshot<T>
	}
	const snapshotStorage: SnapshotStorage<T> = {
		bind: (key) => ({
			read() {
				const raw = storage.getItem(key)
				return isPromiseLike(raw) ? raw.then(parse) : parse(raw)
			},
			write: (value, origin) => storage.setItem(key, JSON.stringify(value, options.replacer), origin),
			remove: (origin) => storage.removeItem(key, origin),
			...(storage.subscribe ? { subscribe: (notify) => storage.subscribe?.(key, notify) ?? (() => undefined) } : {}),
		}),
	}
	storageIdentities.set(snapshotStorage, storageIdentities.get(storage) ?? storage)
	return snapshotStorage
}
