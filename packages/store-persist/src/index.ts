'use client'

/**
 * Source-agnostic persist core. Binds a store to any external substrate through a
 * {@link SourcePort}; URL and storage are adapters layered on top (see `./url`, `./storage`).
 *
 * Manager-agnostic too: the store is reached only through a `StorePort` (`@ez-kit/store-core`), so
 * one mounted `PersistProvider` serves Valtio (`@ez-kit/va-store`) and Zustand (`@ez-kit/zu-store`)
 * stores alike. Consumers import the front (`withPersist`, `useHydrated`, the handles) from their
 * binding package, which pre-binds its manager's port; this package is what both of those wrap.
 *
 * This entrypoint is substrate-neutral: it never imports `react-router`, `next`, `URLSearchParams`,
 * or a storage API. Source adapters live behind their own peer-gated subpaths.
 *
 * This entry deliberately exposes only the app- and adapter-author-facing surface. Low-level engine
 * primitives (bindings, the engine factory, path/key helpers, spec resolution) live on the separate
 * `@ez-kit/store-persist/internals` subpath — import from there only when building a custom adapter.
 */

// --- persist plugin + app-level engines service ---
export { bindPersist, persist, type PersistPluginOptions, useHydrated, usePersistStatus } from './plugin'
export { PERSIST_ENGINES, type PersistEngines } from './service'
export { applyPersist } from './with-persist'

// --- Provider + adapter contract ---
export {
	type AmbientAdapter,
	type EngineMap,
	type PersistAdapter,
	type PersistAdapters,
	type NamedPersistAdapter,
	type PersistMount,
	PersistProvider,
	type PersistProviderProps,
	type RenderScopedAdapter,
	usePersistEngines,
	usePersistence,
} from './provider'

// --- Per-source control handles: typed accessors ($url / $persist) ---
export {
	flushPersist,
	persistHandle,
	type PersistFieldPath,
	type PersistHandle,
	type PersistHandles,
	type UrlHandle,
	urlHandle,
} from './handle'

// --- Decorator + accessor fronts (field declaration) ---
export { persistField, type PersistFieldDecorator, type PersistFieldOptions } from './decorators'
export {
	type AccessorFieldOptions,
	type FieldBuilder,
	type FieldSpec,
	type FieldsBuilder,
	type FieldValueOptions,
	type ValidatedAccessorFieldOptions,
	type ValidatedValueOptions,
} from './accessor'

// --- Codecs ---
export { type AnyCodec, type Codec } from './codecs/codec'
export {
	paramArray,
	type ParamArrayOptions,
	paramBigInt,
	paramBoolean,
	paramDate,
	paramEnum,
	paramJson,
	paramNumber,
	paramString,
} from './codecs'

// --- Core types ---
export type {
	AnyParser,
	CommitCtx,
	FieldDescriptor,
	Keyed,
	KeyedDiff,
	MetaMerge,
	Parser,
	PersistOptions,
	PersistWriteOptions,
	SourcePort,
	SyncSourcePort,
	SyncReadSourcePort,
} from './types'

export type {
	PersistSchema,
	PersistRecordStatus,
	PersistStatus,
	PersistRestoreOptions,
	RestoreOptions,
	RestoreCallOptions,
	RestoreResult,
	RestoreState,
	ReadCtx,
	PersistErrorContext,
	PersistOperation,
} from './types'
export { FutureVersionError, encodeRecord, decodeRecord } from './record'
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
export type { Awaitable, PersistBinding, SnapshotStorage, StoredSnapshot, StringStorage } from './snapshot/storage'
export { localStorageAdapter, sessionStorageAdapter } from './snapshot/web-storage'
export { indexedDbStringAdapter as indexedDbAdapter } from './storage/indexed-db'
export { importLegacySnapshot } from './snapshot/migration'
