export type { PersistStatus, RestoreCallOptions, RestoreResult, RestoreState } from './types'
export { FutureVersionError } from './record'
export { SourceMutationCancelledError } from './source-errors'

export { createJSONStorage } from './snapshot/json'
export {
	attachSnapshotPersistence,
	snapshotControls,
	snapshotStorageKey,
	type PersistConfiguration,
	type SnapshotControls,
} from './snapshot/lifecycle'
export type { SnapshotHandle, SnapshotPersistOptions, SnapshotStatusStore } from './snapshot/controller'
export type {
	Awaitable,
	PersistBinding,
	RouteSnapshotStorage,
	SnapshotStorage,
	StoredSnapshot,
	StringStorage,
} from './snapshot/storage'
export { localStorageAdapter, sessionStorageAdapter } from './snapshot/web-storage'
