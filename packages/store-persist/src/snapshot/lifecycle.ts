import { attachCapability, isManagedStoreConstruction, serializeStoreId } from '@ez-kit/store-core'

import { createSnapshotController } from './controller'
import { isRouteSnapshotStorage, routeBoundaries, storageIdentities } from './storage'

import type { SnapshotHandle, SnapshotPersistOptions } from './controller'
import type { PluginContext, StoreId, StorePlugin, StorePort } from '@ez-kit/store-core'

export type PersistConfiguration<State extends object, Value extends object> =
	| SnapshotPersistOptions<State, Value>
	| readonly [SnapshotPersistOptions<State, Value>, ...SnapshotPersistOptions<State, Value>[]]

export type SnapshotControls = SnapshotHandle & {
	readonly sources: readonly SnapshotHandle[]
	flushAll(): Promise<PromiseSettledResult<void>[]>
	dispose(): void
}

const controlsByStore = new WeakMap<object, SnapshotControls>()

export function snapshotStorageKey(name: string, id?: StoreId): string {
	return id ? 'ez-kit:snapshot:' + JSON.stringify([name, serializeStoreId(id)]) : name
}

export function snapshotControls(store: object): SnapshotControls {
	const controls = controlsByStore.get(store)
	if (!controls) throw new Error('This store has no persistence configuration')
	return controls
}

export function attachSnapshotPersistence<Store extends object, State extends object, Value extends object>(
	store: Store,
	port: StorePort<Store> & { onSeed?(store: Store): void },
	input: State,
	config: PersistConfiguration<State, Value>,
): SnapshotControls {
	if (controlsByStore.has(store)) throw new Error('Persistence is already configured for this store')
	const configurations: readonly SnapshotPersistOptions<State, Value>[] = 'storage' in config ? [config] : config
	const multipleSources = configurations.length > 1
	const entries = configurations.map((options, index) => {
		const label = options.name ?? (isRouteSnapshotStorage(options.storage) ? 'URL' : `storage ${String(index + 1)}`)
		const controller = createSnapshotController(store, port, options, input, multipleSources, label)
		return { options, label, controller }
	})
	const first = entries[0]
	if (!first) throw new Error('Persistence requires a storage')
	const sources = Object.freeze(entries.map(({ controller }) => controller.handle))

	if (multipleSources) {
		const fields = new Map<string, string>()
		const targets = new Map<object | symbol, Map<string | undefined, number>>()
		for (const [index, { options, controller, label }] of entries.entries()) {
			const { storage } = options
			if (!isRouteSnapshotStorage(storage)) {
				const identity = storageIdentities.get(storage) ?? storage
				const keys = targets.get(identity) ?? new Map<string | undefined, number>()
				const previous = keys.get(options.name)
				if (previous !== undefined) {
					const key = options.name === undefined ? '' : ` for key "${options.name}"`
					throw new Error(
						`Persistence entries ${String(previous + 1)} and ${String(index + 1)} target the same storage record${key}`,
					)
				}
				keys.set(options.name, index)
				targets.set(identity, keys)
			}
			for (const key of Object.keys(controller.initialSlice)) {
				const previous = fields.get(key)
				if (previous !== undefined)
					throw new Error(
						`Persistence field "${key}" is selected by both "${previous}" and "${label}". Give each storage its own fields in partialize.`,
					)
				fields.set(key, label)
			}
		}
	}

	let stop: (() => void) | undefined
	let stopRoutes: (() => void) | undefined
	let urlObservers = 0
	let disposed = false
	let hasManagedOwner = isManagedStoreConstruction()
	let canSeed = hasManagedOwner
	let seededFrom: PluginContext['services'] | undefined

	function start(context?: PluginContext) {
		if (disposed) return undefined
		const cleanups: (() => void)[] = []
		try {
			const starts: (() => void)[] = []
			const id =
				context && (context.cached || context.id.path.length > 0 || context.id.id !== 'singleton')
					? context.id
					: undefined
			for (const { options, controller } of entries) {
				if (isRouteSnapshotStorage(options.storage)) continue
				const binding = controller.prepare(snapshotStorageKey(options.name ?? '', id))
				cleanups.push(binding.dispose)
				starts.push(binding.start)
			}
			if (!context && entries.some(({ options }) => isRouteSnapshotStorage(options.storage)))
				throw new Error('URL persistence needs a store Provider under ReactRouterPersistProvider')
			for (const begin of starts) begin()
		} catch (error) {
			for (const cleanup of cleanups.reverse()) cleanup()
			throw error
		}
		const disconnect = () => {
			if (stop !== disconnect) return
			stop = undefined
			for (const cleanup of cleanups.reverse()) cleanup()
		}
		stop = disconnect
		return disconnect
	}

	function startRoutes(context: PluginContext): () => void {
		// Later route matches are navigations, independent of the mounting effect.
		let mounting = true
		const cleanups: (() => void)[] = []
		try {
			for (const { options, controller } of entries) {
				if (!isRouteSnapshotStorage(options.storage)) continue
				cleanups.push(
					options.storage.connect(context.services, controller.initialSlice, (adapter, writeOnConnect) => {
						const binding = controller.prepare('', adapter, writeOnConnect, mounting ? context : undefined)
						binding.start()
						return binding.dispose
					}),
				)
			}
			mounting = false
		} catch (error) {
			for (const cleanup of cleanups.reverse()) cleanup()
			throw error
		}
		return () => {
			for (const cleanup of cleanups.reverse()) cleanup()
		}
	}

	const controls: SnapshotControls = {
		...first.controller.handle,
		sources,
		flushAll() {
			return Promise.allSettled(sources.map((handle) => handle.flush()))
		},
		dispose() {
			disposed = true
			stopRoutes?.()
			stopRoutes = undefined
			stop?.()
		},
	}
	controlsByStore.set(store, controls)
	const route = configurations.map(({ storage }) => storage).find(isRouteSnapshotStorage)
	const plugin: StorePlugin<Store> & { UrlBoundary?: unknown } = {
		UrlBoundary: route && routeBoundaries.get(route),
		name: 'snapshotPersist',
		seedRender(_store, context) {
			if (!canSeed || disposed) return
			canSeed = false
			seededFrom = context.services
			for (const {
				options: { storage },
				controller,
			} of entries) {
				if (!isRouteSnapshotStorage(storage)) continue
				try {
					const snapshot = storage.readRender?.(context.services, controller.initialSlice)
					if (snapshot) {
						controller.seed(snapshot.state)
						port.onSeed?.(store)
					}
				} catch {
					// The committed restore reports validation failures through its normal status channel.
				}
			}
		},
		waitForUrl(services) {
			return (
				!disposed &&
				seededFrom !== services &&
				urlObservers === 0 &&
				entries.some(
					({ options: { storage }, controller }) =>
						isRouteSnapshotStorage(storage) && storage.readRender?.(services, controller.initialSlice) !== undefined,
				)
			)
		},
		setup(_store, context) {
			hasManagedOwner = true
			seededFrom = undefined
			return context.isServer ? undefined : (stop ?? start(context))
		},
		observeUrl(_store, context) {
			if (context.isServer || disposed) return undefined
			// Several Providers can share the same cached instance and query ownership.
			stopRoutes ??= startRoutes(context)
			urlObservers++
			return () => {
				if (--urlObservers === 0) {
					const disconnect = stopRoutes
					stopRoutes = undefined
					disconnect?.()
				}
			}
		},
	}
	attachCapability(store, plugin)
	if (!hasManagedOwner)
		queueMicrotask(() => {
			if (hasManagedOwner || disposed) return
			try {
				start()
			} catch (error) {
				for (const { controller } of entries) controller.failConnection(error)
			}
		})
	return controls
}
