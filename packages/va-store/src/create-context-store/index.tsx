import {
	createManagedStore,
	getChangedControlledEntries,
	pickControlledKeys,
	serializeStoreId,
} from '@ez-kit/store-core'
import { useCapabilities, useServices } from '@ez-kit/store-core/react'
import { createContext, type PropsWithChildren, type ReactElement, useContext, useLayoutEffect, useRef } from 'react'
import { snapshot, subscribe as subscribeValtio, useSnapshot as useValtioSnapshot, type Snapshot } from 'valtio'

import { PACKAGE_TAG } from '../package-tag'
import { withUrlBoundary } from '../url-boundary'
import { useSelector as useProxySelector, type UseSelectorOptions } from '../use-selector'
import { ProxySubscribe, type SubscribeComponent, type SubscribeProps } from '../use-selector/subscribe'

import type { ControlledConfig, ProviderPersistOptions, StoreId } from '@ez-kit/store-core'

/** Names the store in the error, so `createContextStore(f, { name: 'filters' })` reports `filters`. */
const missingProviderError = (name: string): string => `${PACKAGE_TAG} Missing Provider for ${name}`

/** Synthetic id for a non-cached store. There is one instance per Provider, hence a fixed `id`. */
const SINGLETON_ID = 'singleton'
const DEFAULT_STORE_NAME = 'store'
const EMPTY_PATH: readonly string[] = []
/** Seed envelope passed to a `createContextStore` factory. */
export type ContextStoreInit<TDefaultValue> = {
	defaultValue: TDefaultValue
}

export type CreateContextStoreFactory<TState extends object, TDefaultValue> = (
	init: ContextStoreInit<TDefaultValue>,
) => TState

export type UseSnapshotOptions = {
	sync?: boolean
}

export type CreateContextStoreOptions<TState extends object> = {
	/** Group name used to synthesize this store's `StoreId`. Defaults to a stable `'store'`. */
	name?: string
	/** Per-key overrides for fields controlled via the Provider's `value` prop. */
	controlled?: ControlledConfig<TState>
}

/**
 * `defaultValue` is required when the seed has required fields, optional when it doesn't. `value`
 * and `onValueChange` are always optional — the keys present in `value` are the controlled ones.
 */
type ProviderProps<TDefaultValue, TState extends object> = (undefined extends TDefaultValue
	? { defaultValue?: TDefaultValue }
	: { defaultValue: TDefaultValue }) & {
	value?: Partial<TState>
	onValueChange?: (value: Partial<TState>) => void
	address?: StoreId
	persist?: ProviderPersistOptions
}

type StoreProps<TState extends object> = {
	children: (store: TState) => ReactElement
}

export type CreateContextStoreResult<TState extends object, TDefaultValue> = {
	Provider: (props: PropsWithChildren<ProviderProps<TDefaultValue, TState>>) => ReactElement
	/** Reactive read: the readonly, auto-tracked snapshot. Forwards Valtio's `useSnapshot` options. */
	useSnapshot: (options?: UseSnapshotOptions) => Snapshot<TState>
	/**
	 * Write path / escape hatch: the raw, mutable Valtio proxy. Mutate it directly (e.g. `state.count++`).
	 * It does **not** subscribe the calling component — pair it with `useSnapshot()` to render.
	 */
	useStore: () => TState
	/** Selects from the context proxy snapshot, comparing results with Object.is by default. */
	useSelector: <TSelected>(
		selector: (snap: Snapshot<TState>) => TSelected,
		options?: UseSelectorOptions<TSelected>,
	) => TSelected
	/** Reading slot: auto-tracks a snapshot, or compares the result when `selector` is provided. */
	Subscribe: SubscribeComponent<TState>
	/**
	 * Write-only slot: hands the raw proxy from `useStore()` to its children without subscribing, so
	 * store mutations never re-render them. It is **not** memoised — it still renders whenever its
	 * parent does.
	 */
	Store: (props: StoreProps<TState>) => ReactElement
}

function getStoreFromContext<TState extends object>(store: TState | null, name: string): TState {
	if (!store) throw new Error(missingProviderError(name))
	return store
}

/**
 * Writes `changed` into the proxy: `controlled[key].set` when declared, otherwise a batched
 * `Object.assign`. `Object.assign` on a Valtio proxy invokes class accessor setters and wraps a
 * replaced nested object/array in its own proxy — a manual per-key assignment loop would not.
 */
function applyControlledEntries<TState extends object>(
	store: TState,
	changed: Partial<TState>,
	controlled: ControlledConfig<TState>,
): void {
	const direct: Partial<TState> = {}

	for (const key of Object.keys(changed) as (keyof TState)[]) {
		const value = changed[key] as TState[typeof key]
		const set = controlled[key]?.set

		if (set) {
			set(store, value)
		} else {
			direct[key] = value
		}
	}

	if (Object.keys(direct).length > 0) {
		Object.assign(store, direct)
	}
}

/**
 * Capability-aware base store factory. Creates the Valtio proxy once per Provider via `useRef`. Any
 * capability the factory attached to it via `attachCapability` (e.g. snapshot persistence) has its
 * `setup(proxy, ctx)` run once on mount, in attachment order, with the returned `PluginCleanup` run
 * on unmount in reverse order. `ctx.services` resolves app-level services published by an ancestor
 * `ServicesProvider`/`StoreProvider`. `createContextStore` is this factory with no capabilities.
 *
 * Reads go through `useSnapshot()`, which returns the auto-tracked readonly snapshot. Writes go
 * through `useStore()`, which hands back the raw mutable proxy without subscribing.
 */
export function createContextStore<TState extends object, TDefaultValue = undefined>(
	factory: CreateContextStoreFactory<TState, TDefaultValue>,
	options: CreateContextStoreOptions<TState> = {},
): CreateContextStoreResult<TState, TDefaultValue> {
	const StoreContext = createContext<TState | null>(null)
	const controlled: ControlledConfig<TState> = options.controlled ?? {}
	const name = options.name ?? DEFAULT_STORE_NAME
	const storeId: StoreId = { path: EMPTY_PATH, name, id: SINGLETON_ID }

	function Provider(props: PropsWithChildren<ProviderProps<TDefaultValue, TState>>): ReactElement {
		return (
			<ProviderInner
				key={serializeStoreId(props.address ?? storeId)}
				{...props}
			/>
		)
	}

	function ProviderInner(props: PropsWithChildren<ProviderProps<TDefaultValue, TState>>): ReactElement {
		const { children, defaultValue, value, onValueChange } = props as PropsWithChildren<{
			defaultValue: TDefaultValue
			value?: Partial<TState>
			onValueChange?: (value: Partial<TState>) => void
		}>
		const services = useServices()
		const storeRef = useRef<TState | null>(null)
		const isNewStore = storeRef.current === null
		const hasSyncedInitialRef = useRef(false)
		const previousValueRef = useRef<Partial<TState> | undefined>(undefined)
		/**
		 * Controlled values already accounted for — either emitted upwards or just pushed down from
		 * `value`. Anti-echo is a value baseline rather than an "is syncing" flag on purpose: Valtio
		 * defers `subscribe` callbacks to a microtask, so any flag cleared synchronously after the
		 * write is already clear by the time the callback runs, and the echo leaks out.
		 */
		const baselineRef = useRef<Partial<TState>>({})
		const onValueChangeRef = useRef(onValueChange)
		const valueRef = useRef(value)
		onValueChangeRef.current = onValueChange
		valueRef.current = value

		storeRef.current ??= createManagedStore(() => factory({ defaultValue }))
		const store = storeRef.current

		if (isNewStore) {
			// First frame must already reflect `value` — apply it now, synchronously, during render.
			const initialChanges = getChangedControlledEntries<TState>(undefined, value, controlled)
			if (Object.keys(initialChanges).length > 0) {
				applyControlledEntries(store, initialChanges, controlled)
			}
		}

		useCapabilities(store, services, props.address ?? storeId, props.persist)

		useLayoutEffect(() => {
			const isInitialSync = !hasSyncedInitialRef.current
			hasSyncedInitialRef.current = true

			if (!isInitialSync) {
				const changed = getChangedControlledEntries<TState>(previousValueRef.current, value, controlled)
				if (Object.keys(changed).length > 0) {
					// Baseline the intended values *before* writing, so the anti-echo holds whether the
					// store notifies synchronously or, as Valtio does, on a later microtask.
					baselineRef.current = { ...baselineRef.current, ...changed }
					try {
						applyControlledEntries(store, changed, controlled)
					} finally {
						// Re-baselining even when a custom `set` threw keeps a failed write from
						// permanently suppressing later real changes to those keys.
						rebaselineControlledKeys()
					}
				}
			}

			previousValueRef.current = value
			// Keys that only just became controlled are baselined here, so entering `value` never
			// looks like an internal write on the next store notification.
			rebaselineControlledKeys()

			function rebaselineControlledKeys(): void {
				const keys = value ? (Object.keys(value) as (keyof TState)[]) : []
				baselineRef.current = pickControlledKeys(snapshot(store) as TState, keys)
			}
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, [value])

		useLayoutEffect(() => {
			return subscribeValtio(store, () => {
				const controlledKeys = valueRef.current ? (Object.keys(valueRef.current) as (keyof TState)[]) : []
				if (controlledKeys.length === 0) return

				// Emit from the snapshot, never the live proxy: a parent must not receive a mutable
				// handle that writes past the Provider's own write path.
				const current = pickControlledKeys(snapshot(store) as TState, controlledKeys)
				const changed = getChangedControlledEntries<TState>(baselineRef.current, current, controlled)
				baselineRef.current = current
				if (Object.keys(changed).length === 0) return

				onValueChangeRef.current?.(changed)
			})
		}, [store])

		return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
	}

	function useStore(): TState {
		return getStoreFromContext(useContext(StoreContext), name)
	}

	function useSnapshot(snapshotOptions?: UseSnapshotOptions): Snapshot<TState> {
		return useValtioSnapshot(useStore(), snapshotOptions)
	}

	function useSelector<TSelected>(
		selector: (snap: Snapshot<TState>) => TSelected,
		selectorOptions?: UseSelectorOptions<TSelected>,
	): TSelected {
		return useProxySelector(useStore(), selector, selectorOptions)
	}

	function Subscribe<TSelected>(props: SubscribeProps<TState, TSelected>): ReactElement {
		return (
			<ProxySubscribe
				{...props}
				store={useStore()}
			/>
		)
	}

	function Store({ children }: StoreProps<TState>): ReactElement {
		return children(useStore())
	}

	return { Provider: withUrlBoundary(Provider, useStore), useSnapshot, useStore, useSelector, Subscribe, Store }
}
