'use client'

/**
 * Valtio's persist front. Everything here is `@ez-kit/store-persist` with this package's
 * {@link valtioPort} already bound: `withPersist` / `persistFields` know how to read, write and observe a
 * Valtio proxy, and the substrate half (provider, adapters, codecs, handles) is re-exported
 * unchanged, so an app imports one name from one place.
 *
 * Source adapters live on `./storage` and `./url`. The engine's own assembly primitives are NOT
 * re-exported here: they stay internal to `@ez-kit/store-persist`, since binding a new state manager
 * is not a supported extension point yet. Writing a custom source adapter needs none of them — it is
 * a `SourcePort`, and every type for it is on this entry.
 */

import {
	applyPersist,
	attachSnapshotPersistence,
	persist as corePersist,
	snapshotControls,
} from '@ez-kit/store-persist'
import { proxy } from 'valtio'

import { valtioPort } from './port'

import type { StoreEnhancer, StorePlugin } from '@ez-kit/store-core'
import type {
	PersistConfiguration,
	PersistHandles,
	PersistPluginOptions,
	SnapshotControls,
} from '@ez-kit/store-persist'

export { valtioPort } from './port'

/**
 * Factory-position front for the persist plugin: builds the per-source bindings, attaches the
 * `$url` / `$persist` control handles, and registers the plugin so `createContextStore`'s Provider
 * (or the instance cache) connects those bindings to the engines at mount. Only construction moves
 * into the factory phase — each binding still reads its pristine defaults when it connects.
 *
 * Curried like every `with*` wrapper, so `pipe(proxy(…), withHistory(…), withPersist({ fields }))`
 * reads in attachment order and the `fields` builder's selectors are typed against the state the
 * chain has accumulated. The work happens when the enhancer is applied, not when it is built.
 *
 * The handles are on the returned type, on a par with `withHistory`'s `history`, so
 * `store.$url.runWithMeta(…)` type-checks off `useStore()` without the `urlHandle()` accessor (which
 * remains, for a proxy whose type has been widened away). Both slots are always present; a store
 * that declares no field for one of them gets an inert handle there. Unlike `history` they are
 * NON-enumerable, so they are absent from `snapshot()` at runtime even though the widened type
 * reaches it.
 */
export function withPersist<T extends object>(
	options: PersistPluginOptions<NoInfer<T>> = {},
): StoreEnhancer<T, T & PersistHandles<T>> {
	return (target: T) => {
		applyPersist(target, valtioPort, options)
		return target as T & PersistHandles<T>
	}
}

/**
 * The persist capability as a bare plugin, for a proxy that is wired by hand
 * (`attachCapability(proxy, persistFields({ fields }))`) rather than through {@link withPersist}. Same
 * options, same behaviour; `withPersist` is this plus the handles and the attachment.
 */
export function persistFields<T extends object = object>(options: PersistPluginOptions<T> = {}): StorePlugin<T> {
	return corePersist<T, T>(valtioPort, options)
}

export function persist<State extends object, Value extends object = object>(
	store: State,
	options: PersistConfiguration<NoInfer<State>, Value>,
): State {
	attachSnapshotPersistence(store, valtioPort, store, options)
	return store
}

type SnapshotStatus = ReturnType<SnapshotControls['status']['getState']>

const statusByStore = new WeakMap<object, SnapshotStatus>()

export function persistStatus(store: object): Readonly<SnapshotStatus> {
	const existing = statusByStore.get(store)
	if (existing) return existing
	const { status } = snapshotControls(store)
	const state = proxy({ ...status.getState() })
	status.subscribe((next) => Object.assign(state, next))
	statusByStore.set(store, state)
	return state
}

export {
	createJSONStorage,
	importLegacySnapshot,
	indexedDbAdapter,
	localStorageAdapter,
	sessionStorageAdapter,
	snapshotStorageKey,
	snapshotControls as persistControls,
	type Awaitable,
	type PersistBinding,
	type SnapshotControls,
	type SnapshotPersistOptions,
	type SnapshotStorage,
	type StoredSnapshot,
	type StringStorage,
} from '@ez-kit/store-persist'

// --- Substrate half: re-exported from the shared core, unchanged ---
export { PERSIST_ENGINES, type PersistEngines, useHydrated, usePersistStatus } from '@ez-kit/store-persist'
export type { PersistPluginOptions } from '@ez-kit/store-persist'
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
} from '@ez-kit/store-persist'

// --- Per-source control handles: typed accessors ($url / $persist) ---
export {
	flushPersist,
	persistHandle,
	type PersistFieldPath,
	type PersistHandle,
	type PersistHandles,
	type UrlHandle,
	urlHandle,
} from '@ez-kit/store-persist'

// --- Decorator + accessor fronts (field declaration) ---
export { persistField, type PersistFieldDecorator, type PersistFieldOptions } from '@ez-kit/store-persist'
export type {
	AccessorFieldOptions,
	FieldBuilder,
	FieldSpec,
	FieldsBuilder,
	FieldValueOptions,
	ValidatedAccessorFieldOptions,
	ValidatedValueOptions,
} from '@ez-kit/store-persist'

// --- Codecs ---
export type { AnyCodec, Codec } from '@ez-kit/store-persist'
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
} from '@ez-kit/store-persist'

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
	SourcePort,
	SyncSourcePort,
	SyncReadSourcePort,
} from '@ez-kit/store-persist'

export type {
	PersistSchema,
	PersistRecordStatus,
	PersistStatus,
	PersistRestoreOptions,
	RestoreOptions,
	RestoreCallOptions,
	PersistWriteOptions,
	RestoreResult,
	RestoreState,
	ReadCtx,
	PersistErrorContext,
	PersistOperation,
} from '@ez-kit/store-persist'
export { serializePersistAddress, deserializePersistAddress, isWithinScope } from '@ez-kit/store-core'
export type { PersistAddress, StoreId } from '@ez-kit/store-core'

export { FutureVersionError, encodeRecord, decodeRecord } from '@ez-kit/store-persist'
export { SourceMutationCancelledError } from '@ez-kit/store-persist'
