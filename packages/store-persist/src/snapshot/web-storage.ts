import { storageIdentities } from './storage'

import type { StorageChange, StringStorage } from './storage'

type Subscription = { key: string; notify: StorageChange }
type SubscriptionGroup = {
	members: Set<Subscription>
	onStorage: (event: StorageEvent) => void
}
const subscriptions = new WeakMap<Storage, SubscriptionGroup>()

function publish(storage: Storage, key: string | null, origin?: symbol): void {
	for (const subscription of [...(subscriptions.get(storage)?.members ?? [])]) {
		if (key === null || subscription.key === key) subscription.notify(origin)
	}
}

const webStorageIdentities = {
	localStorage: Symbol('localStorage'),
	sessionStorage: Symbol('sessionStorage'),
}

function webStorage(kind: 'localStorage' | 'sessionStorage'): StringStorage {
	const getStorage = () => window[kind]
	const adapter: StringStorage = {
		getItem: (key) => getStorage().getItem(key),
		setItem(key, value, origin) {
			const storage = getStorage()
			const previous = storage.getItem(key)
			storage.setItem(key, value)
			if (previous !== value) publish(storage, key, origin)
		},
		removeItem(key, origin) {
			const storage = getStorage()
			const existed = storage.getItem(key) !== null
			storage.removeItem(key)
			if (existed) publish(storage, key, origin)
		},
		subscribe(key, notify) {
			const storage = getStorage()
			let group = subscriptions.get(storage)
			if (!group) {
				group = {
					members: new Set(),
					onStorage: (event) => {
						if (event.storageArea === storage) publish(storage, event.key)
					},
				}
				subscriptions.set(storage, group)
				window.addEventListener('storage', group.onStorage)
			}
			const subscription = { key, notify }
			const subscribed = group
			subscribed.members.add(subscription)
			return () => {
				subscribed.members.delete(subscription)
				if (subscribed.members.size === 0 && subscriptions.get(storage) === subscribed) {
					subscriptions.delete(storage)
					window.removeEventListener('storage', subscribed.onStorage)
				}
			}
		},
	}
	storageIdentities.set(adapter, webStorageIdentities[kind])
	return adapter
}

export function localStorageAdapter(): StringStorage {
	return webStorage('localStorage')
}

export function sessionStorageAdapter(): StringStorage {
	return webStorage('sessionStorage')
}
