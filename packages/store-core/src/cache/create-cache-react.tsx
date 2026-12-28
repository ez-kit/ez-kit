import {
	createContext,
	useContext,
	useEffect,
	useInsertionEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
	type PropsWithChildren,
	type ReactElement,
	type ReactNode,
} from 'react'

import { capabilitiesOf, createManagedStore } from '../capability'
import { PACKAGE_TAG } from '../package-tag'
import { useRenderServices, useServices, useUrlPersistence } from '../react'
import { serializeStoreId } from '../store-id'

import { toStoreId } from './cache-utils'
import { createInstanceCache, DEFAULT_GC_TIME, type InstanceCache } from './instance-cache'

import type { CacheAddress, CachedStoreOptions, CacheRecord, StoreCacheOptions } from './types'
import type { PluginContext, ProviderPersistOptions } from '../plugin'
import type { StoreId } from '../store-id'

const IS_DEV = process.env.NODE_ENV !== 'production'

const EMPTY_RECORDS: readonly CacheRecord[] = []
const EMPTY_DEFAULTS = Object.freeze({})

export const MISSING_CACHE_PROVIDER = `${PACKAGE_TAG} Missing cache Provider for createCacheReact`

/**
 * User-facing messages a consumer package can override so errors/warnings name its own public API
 * (e.g. `createStoreCache`) rather than the internal `createCacheReact`.
 */
export type CacheReactMessages = {
	/** Thrown when a cache hook/Provider is used with no enclosing cache `Provider`. */
	missingProvider?: string
	/** Dev-only warning when a second cache `Provider` mounts while another is active. Off when omitted. */
	multipleProviders?: string
}

/** The single store-manager-specific dependency: how to reactively read an instance via a selector. */
export type CacheReactOptions<TInstance extends object> = {
	useRead: <S>(instance: TInstance, selector: (snap: unknown) => S) => S
	/**
	 * Stable placeholder that `useFromCache` subscribes to when no live entry exists at the target. Its
	 * state is never read — the selector receives `undefined` — but `useRead` still runs against it, so
	 * managers whose read hook requires a real instance (e.g. Zustand's `useStore` calls `getState`)
	 * must supply one. Defaults to a plain empty object.
	 */
	fallbackInstance?: TInstance
	messages?: CacheReactMessages
}

export type ScopeProps = PropsWithChildren<{
	/** Path segments contributed to descendants. Nested `Scope`s concatenate, outermost first. */
	path: string[]
}>

export type StoreCacheController = {
	keys: (prefix?: readonly string[]) => CacheRecord[]
	clear: (prefix?: readonly string[]) => void
}

type CachedProviderBaseProps = {
	id: string
	path?: string[]
	gcTime?: number
	alwaysCache?: boolean
	persist?: ProviderPersistOptions
}

/**
 * `defaultValue` is required when `TDefaultValue` has required fields, optional when it does not.
 * The conditional ensures consumers cannot silently omit a seed the factory relies on.
 */
export type CachedProviderProps<TDefaultValue extends object> = PropsWithChildren<
	CachedProviderBaseProps &
		(Record<string, never> extends TDefaultValue ? { defaultValue?: TDefaultValue } : { defaultValue: TDefaultValue })
>

export type CachedStoreFactoryInit<TDefaultValue extends object> = { defaultValue: TDefaultValue }

export type CachedStoreFactory<TInstance extends object, TDefaultValue extends object> = (
	init: CachedStoreFactoryInit<TDefaultValue>,
) => TInstance

export type CachedSubscribeProps<TSelected> = {
	selector: (snap: unknown) => TSelected
	children: (state: TSelected) => ReactElement
}

/** Handle returned by `createCachedStore` — a group of keep-alive instances keyed by `(path, id)`. */
export type CachedStoreGroup<TInstance extends object, TDefaultValue extends object> = {
	Provider: (props: CachedProviderProps<TDefaultValue>) => ReactElement
	/** Reactive read: runs `selector` over the manager's snapshot of the group instance. */
	useSelector: <TSelected>(selector: (snap: unknown) => TSelected) => TSelected
	/**
	 * The raw group instance, read straight from context. Unlike {@link CachedStoreGroup.useSelector}
	 * it never goes through `useRead`, so it registers no subscription at all and a state change alone
	 * can never re-render the caller.
	 */
	useInstance: () => TInstance
	Subscribe: <TSelected>(props: CachedSubscribeProps<TSelected>) => ReactElement
	/** Imperative get-if-alive at `(path, id)`. Returns the live instance or `undefined`. Never creates. */
	getFromCache: (target: CacheAddress) => TInstance | undefined
	/** Reactive, passive cross-tree read at `(path, id)`. Snapshot is `undefined` when no live entry. */
	useFromCache: <TSelected>(target: CacheAddress, selector: (snap: unknown) => TSelected) => TSelected
	/** Remove an idle entry immediately, or release it after its last Provider leaves. */
	remove: (target: CacheAddress) => void
}

export type CacheReact<TInstance extends object> = {
	Provider: (props: PropsWithChildren) => ReactElement
	Scope: (props: ScopeProps) => ReactElement
	useCache: () => StoreCacheController
	useCacheKeys: (prefix?: readonly string[]) => CacheRecord[]
	createCachedStore: <TDefaultValue extends object = Record<string, never>>(
		factory: CachedStoreFactory<TInstance, TDefaultValue>,
		options: CachedStoreOptions,
	) => CachedStoreGroup<TInstance, TDefaultValue>
}

export function createCacheReact<TInstance extends object>(
	opts: CacheReactOptions<TInstance>,
	cacheOptions: StoreCacheOptions = {},
): CacheReact<TInstance> {
	const { useRead } = opts
	const fallbackInstance = opts.fallbackInstance ?? ({} as TInstance)
	const missingProviderMessage = opts.messages?.missingProvider ?? MISSING_CACHE_PROVIDER
	const multipleProvidersMessage = opts.messages?.multipleProviders
	const cacheGcTime = cacheOptions.gcTime ?? DEFAULT_GC_TIME
	const CacheContext = createContext<InstanceCache | null>(null)
	const ScopeContext = createContext<readonly string[]>([])
	let activeCache: InstanceCache | null = null
	const registeredGroupNames = new Set<string>()

	function registerGroupName(name: string): void {
		if (!IS_DEV) return
		if (registeredGroupNames.has(name)) {
			console.warn(
				`${PACKAGE_TAG} createCachedStore({ name: '${name}' }) was called more than once on the same cache. ` +
					'Give each group a unique name, or call createCachedStore once at module top-level.',
			)
		}
		registeredGroupNames.add(name)
	}

	function Provider({ children }: PropsWithChildren): ReactElement {
		const [cache] = useState(() => createInstanceCache({ defaultGcTime: cacheGcTime }))
		const ended = useRef(false)
		// Insertion effects identify a genuine container removal without replaying during
		// StrictMode's synthetic effect disconnect. Cleanup/I/O stays in the passive phase.
		useInsertionEffect(
			() => () => {
				ended.current = true
			},
			[],
		)

		useEffect(() => {
			// Imperative access (getFromCache/remove) is client-only; the cache never becomes "active" on the server.
			if (IS_DEV && multipleProvidersMessage && activeCache !== null && activeCache !== cache) {
				console.warn(multipleProvidersMessage)
			}
			activeCache = cache
			return () => {
				if (activeCache === cache) activeCache = null
				if (ended.current) cache.dispose()
			}
		}, [cache])

		return <CacheContext.Provider value={cache}>{children}</CacheContext.Provider>
	}

	function Scope({ path, children }: ScopeProps): ReactElement {
		const inherited = useContext(ScopeContext)
		const pathKey = JSON.stringify(path)
		const value = useMemo(
			() => [...inherited, ...path],
			// eslint-disable-next-line react-hooks/exhaustive-deps
			[inherited, pathKey],
		)
		return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>
	}

	function useRequiredCache() {
		const cache = useContext(CacheContext)
		if (!cache) throw new Error(missingProviderMessage)
		return cache
	}

	function useCacheKeys(prefix?: readonly string[]): CacheRecord[] {
		const cache = useRequiredCache()
		const records = useSyncExternalStore(cache.subscribe, cache.getKeysSnapshot, () => EMPTY_RECORDS)
		const prefixKey = JSON.stringify(prefix)
		return useMemo<CacheRecord[]>(
			() => cache.keys(prefix),
			// eslint-disable-next-line react-hooks/exhaustive-deps
			[cache, records, prefixKey],
		)
	}

	function useCache(): StoreCacheController {
		const cache = useRequiredCache()
		return { keys: cache.keys, clear: cache.clear }
	}

	function createCachedStore<TDefaultValue extends object = Record<string, never>>(
		factory: CachedStoreFactory<TInstance, TDefaultValue>,
		options: CachedStoreOptions,
	): CachedStoreGroup<TInstance, TDefaultValue> {
		const { name } = options
		registerGroupName(name)
		const groupGcTime = options.gcTime ?? cacheGcTime

		const StoreContext = createContext<{ instance: TInstance; key: string; cache: InstanceCache } | null>(null)
		const MISSING_GROUP_PROVIDER = `${PACKAGE_TAG} Missing <${name}.Provider>`

		type RenderCandidate = {
			deferred?: boolean
			instance: TInstance
			defaultValue: TDefaultValue
			services: PluginContext['services']
		}
		type CandidateReferences = Map<string, Set<WeakRef<RenderCandidate>>>
		const candidatesByCache = new WeakMap<InstanceCache, CandidateReferences>()
		const committingByCache = new WeakMap<InstanceCache, Map<string, { instance: TInstance; owners: number }>>()
		const abandonedCandidates = new FinalizationRegistry<{
			candidates: CandidateReferences
			key: string
			reference: WeakRef<RenderCandidate>
		}>(({ candidates, key, reference }) => {
			const entries = candidates.get(key)
			entries?.delete(reference)
			if (entries?.size === 0) candidates.delete(key)
		})

		// Both the owner and readers at the same address adopt the committed instance.
		// Until then only descendants of this Provider can see its private candidate.
		function useEntry<T extends TInstance | undefined>(cache: InstanceCache, id: StoreId, local: T) {
			return useSyncExternalStore(
				cache.subscribe,
				() => (cache.getInstance(id) as TInstance | undefined) ?? local,
				() => local,
			)
		}

		function useGroupInstance(): TInstance {
			const instance = useContext(StoreContext)?.instance
			if (!instance) throw new Error(MISSING_GROUP_PROVIDER)
			return instance
		}

		function useSelector<TSelected>(selector: (snap: unknown) => TSelected): TSelected {
			return useRead(useGroupInstance(), selector)
		}

		function Subscribe<TSelected>({ selector, children }: CachedSubscribeProps<TSelected>): ReactElement {
			return children(useSelector(selector))
		}

		type ProviderInnerProps = {
			storeId: StoreId
			defaultValue: TDefaultValue
			gcTime: number
			services: PluginContext['services']
			persist: ProviderPersistOptions | undefined
			children: ReactNode
		}

		function ProviderInner({
			storeId,
			defaultValue,
			gcTime,
			services,
			persist,
			children,
		}: ProviderInnerProps): ReactElement {
			const cache = useRequiredCache()

			// Lazy: resolve the instance once per fresh mount. On the server there is no shared cache —
			// build an ephemeral instance per render and skip plugin/observer wiring.
			const key = serializeStoreId(storeId)
			const renderServices = useRenderServices(services)
			const seedServices = persist?.url === false ? services : renderServices
			const context: PluginContext = { services, id: storeId, cached: true, isServer: typeof window === 'undefined' }
			const [candidate] = useState<RenderCandidate>(() => {
				// Only initialize private instances. A retained instance may have live subscribers.
				function create() {
					const instance = createManagedStore(() => factory({ defaultValue }))
					const seed = { ...context, services: seedServices }
					for (const plugin of capabilitiesOf(instance)) plugin.seedRender?.(instance, seed)
					return instance
				}
				if (context.isServer) return { instance: create(), defaultValue, services: seedServices }
				let candidates = candidatesByCache.get(cache)
				if (!candidates) {
					candidates = new Map()
					candidatesByCache.set(cache, candidates)
				}
				let references = candidates.get(key)
				if (!references) {
					references = new Set()
					candidates.set(key, references)
				}
				let deferred = false
				let shared: RenderCandidate | undefined
				for (const reference of references) {
					const value = reference.deref()
					if (!value) references.delete(reference)
					else if (value.defaultValue === defaultValue) {
						// An unseeded sibling can be hydrated on connection. A disabled owner
						// must wait for a seeded sibling to commit before adopting its store.
						if (value.services === seedServices || value.services === services) shared = value
						else if (value.services === renderServices) deferred = true
					}
				}
				const instance = cache.getOrCreate(storeId, () => shared?.instance ?? create(), {
					gcTime,
					context,
					deferSetup: true,
				})
				if (shared?.instance === instance) return shared
				const candidate = { instance, defaultValue, services: seedServices, deferred }
				const reference = new WeakRef(candidate)
				references.add(reference)
				abandonedCandidates.register(candidate, { candidates, key, reference }, candidate)
				return candidate
			})
			// A concurrent sibling may commit this address before our candidate does. Subscribe to
			// committed membership so every owner converges on the same canonical instance.
			const instance = useEntry(cache, storeId, candidate.instance)
			useUrlPersistence(instance, context, persist)
			const plugins = capabilitiesOf(instance)

			// A retained store cannot be changed speculatively. Only delay a new reader
			// when it must reconnect to a URL before observing the cached value.
			const [waiting, setWaiting] = useState(
				() => candidate.deferred === true || plugins.some((plugin) => plugin.waitForUrl?.(seedServices)),
			)
			useLayoutEffect(() => {
				if (waiting) setWaiting(false)
			}, [waiting])
			const deferred = waiting && candidate.deferred
			for (const plugin of plugins) plugin.validateContext?.(instance, context)

			// Compatible cold owners already share their render candidate. This commit-only check
			// diagnoses conflicting initialization without setup, subscriptions or React notifications.
			useInsertionEffect(() => {
				if (deferred) return
				let committing = committingByCache.get(cache)
				if (!committing) {
					committing = new Map()
					committingByCache.set(cache, committing)
				}
				const existing = committing.get(key)
				if (existing && existing.instance !== instance)
					throw new Error(`${PACKAGE_TAG} Concurrent <${name}.Provider> owners must share defaultValue and services`)
				const owner = existing ?? { instance, owners: 0 }
				owner.owners += 1
				committing.set(key, owner)
				candidatesByCache.get(cache)?.delete(key)
				abandonedCandidates.unregister(candidate)
				return () => {
					owner.owners -= 1
					if (owner.owners === 0) committing.delete(key)
				}
			}, [cache, candidate, instance, key, deferred])

			useEffect(() => {
				if (deferred) return
				const observed = cache.addObserver(storeId, { instance, gcTime, context })
				return () => {
					cache.removeObserver(storeId, observed)
				}
				// eslint-disable-next-line react-hooks/exhaustive-deps
			}, [cache, instance, deferred])

			const owner = useMemo(() => ({ instance, key, cache }), [instance, key, cache])
			return <StoreContext.Provider value={owner}>{waiting ? null : children}</StoreContext.Provider>
		}

		function Provider(props: CachedProviderProps<TDefaultValue>): ReactElement {
			const { id, path, gcTime, alwaysCache, persist, children } = props
			const providedDefaults = (props as { defaultValue?: TDefaultValue }).defaultValue
			const inheritedScope = useContext(ScopeContext)
			const services = useServices()
			const resolvedPath = path?.length ? [...inheritedScope, ...path] : inheritedScope
			const resolvedGcTime = alwaysCache ? Infinity : (gcTime ?? groupGcTime)
			const seedDefaultValue: TDefaultValue = providedDefaults ?? (EMPTY_DEFAULTS as TDefaultValue)
			const storeId: StoreId = { path: resolvedPath, name, id }
			const remountKey = serializeStoreId(storeId)
			return (
				<ProviderInner
					key={remountKey}
					storeId={storeId}
					defaultValue={seedDefaultValue}
					gcTime={resolvedGcTime}
					services={services}
					persist={persist}
				>
					{children}
				</ProviderInner>
			)
		}

		function getFromCache(target: CacheAddress): TInstance | undefined {
			return activeCache?.getInstance(toStoreId(target, name)) as TInstance | undefined
		}

		function useFromCache<TSelected>(target: CacheAddress, selector: (snap: unknown) => TSelected): TSelected {
			const cache = useRequiredCache()
			const storeId = toStoreId(target, name)
			const owner = useContext(StoreContext)
			const local = owner?.cache === cache && owner.key === serializeStoreId(storeId) ? owner.instance : undefined
			const live = useEntry(cache, storeId, local)
			// Subscribe to a stable empty placeholder when there is no live entry; the selector ignores its
			// snapshot (passes `undefined`), so the placeholder's shape is never read.
			const subscribed = live ?? fallbackInstance
			return useRead(subscribed, (snap) => selector(live ? snap : undefined))
		}

		function remove(target: CacheAddress): void {
			activeCache?.remove(toStoreId(target, name))
		}

		return { Provider, useSelector, useInstance: useGroupInstance, Subscribe, getFromCache, useFromCache, remove }
	}

	return { Provider, Scope, useCache, useCacheKeys, createCachedStore }
}
