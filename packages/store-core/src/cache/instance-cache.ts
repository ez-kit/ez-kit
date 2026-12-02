import { capabilitiesOf } from '../capability'
import {
	collectCapabilityCleanupErrors,
	setupCapabilities,
	throwCapabilityCleanupErrors,
} from '../capability-lifecycle'
import { serializeStoreId } from '../store-id'

import { createMembershipView, startsWithPrefix, toRecords, updateMembership } from './cache-utils'

import type { InstanceMeta, MembershipView } from './cache-types'
import type { CacheRecord, CreateOptions, ObserveOptions } from './types'
import type { PluginCleanup } from '../plugin'
import type { StoreId } from '../store-id'

export const DEFAULT_GC_TIME = 5 * 60 * 1000

/**
 * Pure, manager-agnostic instance cache. Holds opaque instances keyed by a serialized `StoreId`, with
 * observer ref-counting and timer-based GC. MUST NOT import React or any store manager.
 */
export type InstanceCache = {
	/** Miss: create + run plugin setups; hit: return the existing instance with NO re-run. */
	getOrCreate: <T extends object>(id: StoreId, create: () => T, opts: CreateOptions) => T
	/** Register a mounted observer; keeps the entry alive and cancels any pending eviction. */
	addObserver: (id: StoreId, options?: ObserveOptions) => object | undefined
	/** Unregister an observer; when the last one leaves, schedule eviction after the entry's `gcTime`. */
	removeObserver: (id: StoreId, instance?: object) => void
	/** Flat coordinates of live entries, optionally filtered to a path subtree. Non-reactive snapshot. */
	keys: (prefix?: readonly string[]) => CacheRecord[]
	/** Remove idle entries immediately; active entries release when their last observer leaves. */
	clear: (prefix?: readonly string[]) => void
	/** Remove one entry now if idle, or after its last observer leaves. No-op when absent. */
	remove: (id: StoreId) => void
	/** End the owning container lifetime and release every entry, including active observers. */
	dispose: () => void
	/** Subscribe to membership changes (entries added/removed). For the React layer. */
	subscribe: (listener: () => void) => () => void
	/**
	 * Stable membership snapshot for `useSyncExternalStore`. Returns the same array reference until
	 * membership changes, so React's snapshot caching invariant holds.
	 */
	getKeysSnapshot: () => readonly CacheRecord[]
	/** Live instance for `id` if currently mounted in the cache, without affecting its lifecycle. */
	getInstance: (id: StoreId) => object | undefined
}

type CacheConfig = { defaultGcTime?: number }

export function createInstanceCache(options: CacheConfig = {}): InstanceCache {
	// Reserved default: entries always supply an explicit `gcTime` via `CreateOptions` today, so the
	// cache-level default is accepted (parity with the React-layer config) but not yet consulted.
	const { defaultGcTime: _defaultGcTime = DEFAULT_GC_TIME } = options
	let disposed = false
	const metaByKey = new Map<string, InstanceMeta>()
	const creating = new Set<string>()
	const membership: MembershipView = createMembershipView()
	// Cached keys snapshot for useSyncExternalStore: recomputed only when membership changes.
	let keysSnapshot: readonly CacheRecord[] = toRecords(membership.getSnapshot().values())

	function setMembership(storeId: StoreId, instance: object | undefined): void {
		const current = membership.getSnapshot()
		const next = updateMembership(current, storeId, instance)
		if (next !== current) {
			// Recompute the cached keys snapshot BEFORE notifying. `membership.set` invokes subscribers
			// synchronously, and `useSyncExternalStore` consumers read `getKeysSnapshot()` at notify time —
			// so the snapshot must already reflect `next`, or the change is missed.
			keysSnapshot = toRecords(next.values())
			membership.set(next)
		}
	}

	function runCleanups(meta: InstanceMeta): unknown[] {
		if (meta.cleared) return []
		meta.cleared = true
		return [...collectCapabilityCleanupErrors(takeObservers(meta)), ...collectCapabilityCleanupErrors(meta.cleanups)]
	}

	function takeObservers(meta: InstanceMeta): readonly PluginCleanup[] {
		const cleanups = meta.observerCleanups
		meta.observerCleanups = []
		return cleanups
	}

	function dropEntry(key: string, meta: InstanceMeta): unknown[] {
		if (meta.evictionTimer) clearTimeout(meta.evictionTimer)
		meta.evictionTimer = undefined
		const errors = runCleanups(meta)
		// A cleanup may remove this entry recursively and create a replacement. Releasing the
		// obsolete lifetime must never delete that newer entry or its membership.
		if (metaByKey.get(key) === meta) {
			metaByKey.delete(key)
			try {
				setMembership(meta.storeId, undefined)
			} catch (error) {
				errors.push(error)
			}
		}
		return errors
	}

	/**
	 * Eviction timer callback for a single entry. The timer is the authority on the deadline: it is
	 * installed only when the last observer leaves and cleared the moment one returns, so reaching
	 * here means the entry is due. Deliberately does NOT re-derive expiry from `Date.now()` — the
	 * wall clock drifts against the runtime's timer clock, so a marginally early fire would fail
	 * that comparison and strand the entry alive with no timer left to retry it.
	 */
	function evictIfIdle(key: string): void {
		const meta = metaByKey.get(key)
		if (!meta) return
		meta.evictionTimer = undefined
		if (meta.observerCount > 0) return
		throwCapabilityCleanupErrors(dropEntry(key, meta))
	}

	function scheduleEviction(storeId: StoreId): void {
		const key = serializeStoreId(storeId)
		const meta = metaByKey.get(key)
		if (!meta || meta.observerCount > 0) return
		if (meta.evictionTimer) {
			clearTimeout(meta.evictionTimer)
			meta.evictionTimer = undefined
		}
		if (!meta.evictOnIdle && meta.gcTime === Infinity) return
		// Per-entry timer: a fired deadline must never sweep siblings whose own gcTime is not up yet.
		meta.evictionTimer = setTimeout(
			() => {
				evictIfIdle(key)
			},
			meta.evictOnIdle ? 0 : meta.gcTime,
		)
	}

	function getOrCreate<T extends object>(id: StoreId, create: () => T, opts: CreateOptions): T {
		assertOpen()
		const key = serializeStoreId(id)
		const existing = metaByKey.get(key)
		if (existing) {
			for (const plugin of capabilitiesOf(existing.instance)) plugin.validateContext?.(existing.instance, opts.context)
			assertOpen()
			return existing.instance as T
		}

		if (creating.has(key)) throw new Error(`Cannot create the same store cache entry recursively: ${key}`)
		creating.add(key)
		try {
			const instance = create()
			const plugins = capabilitiesOf(instance)
			for (const plugin of plugins) plugin.validateContext?.(instance, opts.context)
			assertOpen()
			// Render candidates belong to their React owner until it commits. Publishing them here
			// would retain abandoned Suspense defaults and services without an observer or GC deadline.
			if (opts.deferSetup) return instance
			const cleanups = setupCapabilities(instance, plugins, opts.context)
			if (disposed) {
				const error = disposedError()
				const failures = collectCapabilityCleanupErrors(cleanups)
				if (failures.length) throw new AggregateError([error, ...failures], 'Store cache creation and rollback failed')
				throw error
			}
			const meta: InstanceMeta = {
				instance,
				storeId: id,
				observerCount: 0,
				context: opts.context,
				observerCleanups: [],
				gcTime: opts.gcTime,
				evictOnIdle: false,
				evictionTimer: undefined,
				cleanups,
				cleared: false,
			}
			metaByKey.set(key, meta)
			return instance
		} finally {
			creating.delete(key)
		}
	}

	function disposedError(): Error {
		return new Error('Cannot create an entry in a disposed store cache')
	}

	function assertOpen(): void {
		if (disposed) throw disposedError()
	}

	function addObserver(id: StoreId, options?: ObserveOptions): object | undefined {
		if (options) getOrCreate(id, () => options.instance, { gcTime: options.gcTime, context: options.context })
		const meta = metaByKey.get(serializeStoreId(id))
		if (!meta) return
		meta.observerCount += 1
		if (meta.observerCount === 1) {
			try {
				meta.observerCleanups = setupCapabilities(
					meta.instance,
					capabilitiesOf(meta.instance),
					options?.context ?? meta.context,
					'observe',
				)
			} catch (error) {
				meta.observerCount -= 1
				scheduleEviction(id)
				throw error
			}
			if (meta.cleared) {
				throwCapabilityCleanupErrors(collectCapabilityCleanupErrors(takeObservers(meta)))
				return
			}
		}
		if (meta.evictionTimer) {
			clearTimeout(meta.evictionTimer)
			meta.evictionTimer = undefined
		}
		setMembership(id, meta.instance)
		return meta.instance
	}

	function removeObserver(id: StoreId, instance?: object): void {
		const meta = metaByKey.get(serializeStoreId(id))
		if (!meta || (instance !== undefined && meta.instance !== instance)) return
		meta.observerCount = Math.max(0, meta.observerCount - 1)
		if (meta.observerCount === 0) {
			const errors = collectCapabilityCleanupErrors(takeObservers(meta))
			if (metaByKey.get(serializeStoreId(id)) === meta) scheduleEviction(id)
			throwCapabilityCleanupErrors(errors)
		}
	}

	function getInstance(id: StoreId): object | undefined {
		// Membership alone decides liveness. Screening on a wall-clock deadline here would let this
		// answer flip without any membership change — and `useFromCache` recomputes its live instance
		// only when the membership signature changes, so the two would disagree.
		return membership.getSnapshot().get(serializeStoreId(id))?.instance
	}

	function keys(prefix?: readonly string[]): CacheRecord[] {
		return toRecords(membership.getSnapshot().values(), prefix)
	}

	function removeEntry(key: string, meta: InstanceMeta): unknown[] {
		if (meta.observerCount > 0) {
			meta.evictOnIdle = true
			return []
		}
		return dropEntry(key, meta)
	}

	function clear(prefix?: readonly string[]): void {
		const errors: unknown[] = []
		for (const [key, meta] of [...metaByKey]) {
			if (!prefix || startsWithPrefix(meta.storeId.path, prefix)) errors.push(...removeEntry(key, meta))
		}
		throwCapabilityCleanupErrors(errors)
	}

	function remove(id: StoreId): void {
		const key = serializeStoreId(id)
		const meta = metaByKey.get(key)
		if (meta) throwCapabilityCleanupErrors(removeEntry(key, meta))
	}

	function dispose(): void {
		if (disposed) return
		disposed = true
		const errors: unknown[] = []
		for (const [key, meta] of [...metaByKey]) errors.push(...dropEntry(key, meta))
		throwCapabilityCleanupErrors(errors)
	}

	return {
		getOrCreate,
		addObserver,
		removeObserver,
		getInstance,
		keys,
		clear,
		remove,
		dispose,
		subscribe: membership.subscribe,
		getKeysSnapshot: () => keysSnapshot,
	}
}
