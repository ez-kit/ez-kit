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
