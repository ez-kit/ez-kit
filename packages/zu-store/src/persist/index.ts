'use client'

/**
 * Zustand's persist front. Everything here is `@ez-kit/store-persist` with this package's
 * {@link zustandPort} already bound: `withPersist` / `persistFields` know how to read, write and observe a
 * Zustand store, and the substrate half (provider, adapters, codecs, handles) is re-exported
 * unchanged, so an app imports one name from one place.
 *
 * The one shape that differs from `@ez-kit/va-store` is where the state type comes from: a Zustand
 * store is a handle, so the `fields` selectors are typed against `ExtractState<TStore>` while the
 * handles (`$url` / `$persist`) are attached to — and read off — the handle itself.
 */

import { applyPersist, attachSnapshotPersistence, persist as corePersist } from '@ez-kit/store-persist'

import { zustandPort } from './port'

import type { StoreEnhancer, StorePlugin } from '@ez-kit/store-core'
import type {
	PersistConfiguration,
	PersistHandles,
	PersistPluginOptions,
	SnapshotControls,
} from '@ez-kit/store-persist'
import type { ExtractState, StateCreator, StoreApi, StoreMutatorIdentifier } from 'zustand/vanilla'

export { zustandPort } from './port'

/**
 * Factory-position front for the persist plugin: builds the per-source bindings, attaches the
 * `$url` / `$persist` control handles to the store handle, and registers the plugin so
 * `createContextStore`'s Provider (or the instance cache) connects those bindings to the engines at
 * mount. Only construction happens in the factory phase — each binding still reads its pristine
 * defaults when it connects.
 *
 * Applied through `pipe`, so it composes with the store the way `withHistory` composes with the
 * initializer: `pipe(createStore<Filters>()(init), withPersist({ fields }))`. The `fields` builder's
 * selectors are typed against the store's state, not its handle.
 */
export function withPersist<TStore extends StoreApi<object>>(
	options: PersistPluginOptions<NoInfer<ExtractState<TStore>>> = {},
): StoreEnhancer<TStore, TStore & PersistHandles<ExtractState<TStore>>> {
	return (target: TStore) => {
		applyPersist(target, zustandPort, options)
		return target as TStore & PersistHandles<ExtractState<TStore>>
	}
}

/**
 * The persist capability as a bare plugin, for a store that is wired by hand —
 * `attachCapability(store, persistFields({ fields }))`. Same options, same behaviour; {@link withPersist}
 * is this plus the `$url` / `$persist` handles and the attachment.
 */
export function persistFields<TStore extends StoreApi<object>>(
	options: PersistPluginOptions<ExtractState<TStore>> = {},
): StorePlugin<TStore> {
	return corePersist<TStore, ExtractState<TStore>>(zustandPort, options)
}

declare module 'zustand/vanilla' {
	/* eslint-disable @typescript-eslint/consistent-type-definitions -- declaration merging requires interface */
	interface StoreMutators<S, A> {
		'ez-kit/persist': S & { persist: A }
	}
	/* eslint-enable @typescript-eslint/consistent-type-definitions */
}

export function persist<
	State extends object,
	Value extends object = object,
	Before extends [StoreMutatorIdentifier, unknown][] = [],
	After extends [StoreMutatorIdentifier, unknown][] = [],
>(
	init: StateCreator<State, [...Before, ['ez-kit/persist', SnapshotControls]], After>,
	options: PersistConfiguration<NoInfer<State>, Value>,
): StateCreator<State, Before, [['ez-kit/persist', SnapshotControls], ...After]> {
	const creator: StateCreator<State> = (set, get, api) => {
		const initial = (init as unknown as StateCreator<State>)(set, get, api)
		const persist = attachSnapshotPersistence(api, zustandPort, initial, options)
		Object.defineProperty(api, 'persist', { value: persist })
		return initial
	}
	return creator as unknown as StateCreator<State, Before, [['ez-kit/persist', SnapshotControls], ...After]>
}

export {
	createJSONStorage,
	importLegacySnapshot,
	indexedDbAdapter,
	localStorageAdapter,
	sessionStorageAdapter,
	snapshotStorageKey,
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

// --- Accessor front (field declaration) ---
export type { PersistFieldDecorator } from '@ez-kit/store-persist'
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
