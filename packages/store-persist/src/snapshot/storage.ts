import type { UrlBoundary } from '../url/url-boundary'
import type { ServiceRegistry } from '@ez-kit/store-core'

export type Awaitable<T> = T | PromiseLike<T>

export type StorageChange = (origin?: symbol) => void

export type StringStorage = {
	getItem(key: string): Awaitable<string | null>
	setItem(key: string, value: string, origin?: symbol): Awaitable<void>
	removeItem(key: string, origin?: symbol): Awaitable<void>
	subscribe?(key: string, notify: StorageChange): () => void
}

export type StoredSnapshot<T extends object> = { state: T; version?: number }

export type PersistBinding<T extends object> = {
	read(signal?: AbortSignal): Awaitable<StoredSnapshot<T> | null>
	write(value: StoredSnapshot<T>, origin?: symbol): Awaitable<void>
	remove(origin?: symbol): Awaitable<void>
	subscribe?(notify: StorageChange): () => void
}

export type SnapshotStorage<T extends object> = {
	bind(key: string): PersistBinding<T>
}

// Keep storage identity internal and available without opening storage during store creation.
export const storageIdentities = new WeakMap<object, object | symbol>()

/** Storage whose connection follows the owning React view. */
export type RouteSnapshotStorage = {
	readonly kind: 'route-query'
	/** Purely read the location represented by the current React render for synchronous store seeding. */
	readRender?(
		services: ServiceRegistry,
		initial: Record<string, unknown>,
	): StoredSnapshot<Record<string, unknown>> | undefined
	connect(
		services: ServiceRegistry,
		initial: Record<string, unknown>,
		activate: (binding: PersistBinding<object>, writeOnConnect?: PersistBinding<object>['write']) => () => void,
	): () => void
}

// Keep the React Router component out of the public storage surface and the
// framework-independent persistence entry's runtime dependencies.
export const routeBoundaries = new WeakMap<RouteSnapshotStorage, typeof UrlBoundary>()

export function isRouteSnapshotStorage(value: object): value is RouteSnapshotStorage {
	return 'kind' in value && value.kind === 'route-query'
}
