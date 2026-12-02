import { attachCapability, isManagedStoreConstruction, serializeStoreId } from '@ez-kit/store-core'

import { createSnapshotController } from './controller'
import { isRouteSnapshotStorage } from './storage'

import type { SnapshotHandle, SnapshotPersistOptions } from './controller'
import type { PluginContext, StoreId, StorePort } from '@ez-kit/store-core'

export type PersistConfiguration<State extends object, Value extends object> =
	| SnapshotPersistOptions<State, Value>
	| readonly [SnapshotPersistOptions<State, Value>, ...SnapshotPersistOptions<State, Value>[]]

export type SnapshotControls = SnapshotHandle & {
	sources: Readonly<Record<string, SnapshotHandle>>
	flushAll(): Promise<Record<string, PromiseSettledResult<void>>>
	dispose(): void
}

const ownersByStore = new WeakMap<object, Set<{ priority: number; keys: Set<string> }>>()
const controlsByStore = new WeakMap<object, SnapshotControls>()

function ownersFor(store: object) {
	let owners = ownersByStore.get(store)
	if (!owners) {
		owners = new Set()
		ownersByStore.set(store, owners)
	}
	return owners
}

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
	port: StorePort<Store>,
	input: State,
	config: PersistConfiguration<State, Value>,
): SnapshotControls {
	if (controlsByStore.has(store)) throw new Error('Persistence is already configured for this store')
	const configurations: readonly SnapshotPersistOptions<State, Value>[] = 'storage' in config ? [config] : config
	const owners = ownersFor(store)
	const entries = configurations
		.map((options) => ({ options, controller: createSnapshotController(store, port, options, input, owners) }))
		.sort((left, right) => {
			const priority = (options: SnapshotPersistOptions<State, Value>) =>
				isRouteSnapshotStorage(options.storage) ? Number.POSITIVE_INFINITY : (options.priority ?? 0)
			const a = priority(left.options)
			const b = priority(right.options)
			return a === b ? 0 : b - a
		})
	const sources = Object.fromEntries(
		entries.map(({ options, controller }) => [
			options.source ?? options.name ?? (isRouteSnapshotStorage(options.storage) ? 'url' : 'default'),
			controller.handle,
		]),
	)
	const first = entries[0]
	if (!first || new Set(Object.keys(sources)).size !== entries.length)
		throw new Error('Persistence sources must be unique')

	let stop: (() => void) | undefined
	let stopRoutes: (() => void) | undefined
	let disposed = false
	let hasManagedOwner = isManagedStoreConstruction()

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
			if (!context?.cached) cleanups.push(startRoutes(context))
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

	function startRoutes(context?: PluginContext): () => void {
		if (disposed || stopRoutes) return () => undefined
		const cleanups: (() => void)[] = []
		try {
			for (const { options, controller } of entries) {
				if (!isRouteSnapshotStorage(options.storage)) continue
				if (!context) throw new Error('URL persistence needs a store Provider under ReactRouterPersistProvider')
				cleanups.push(
					options.storage.connect(context.services, controller.initialSlice, (adapter) => {
						const binding = controller.prepare('', adapter)
						binding.start()
						return binding.dispose
					}),
				)
			}
		} catch (error) {
			for (const cleanup of cleanups.reverse()) cleanup()
			throw error
		}
		const disconnect = () => {
			if (stopRoutes !== disconnect) return
			stopRoutes = undefined
			for (const cleanup of cleanups.reverse()) cleanup()
		}
		stopRoutes = disconnect
		return disconnect
	}

	const controls: SnapshotControls = {
		...first.controller.handle,
		sources,
		async flushAll() {
			const named = Object.entries(controls.sources)
			const outcomes = await Promise.all(
				named.map(async ([name, handle]): Promise<[string, PromiseSettledResult<void>]> => {
					try {
						await handle.flush()
						return [name, { status: 'fulfilled', value: undefined }]
					} catch (reason) {
						return [name, { status: 'rejected', reason }]
					}
				}),
			)
			return Object.fromEntries(outcomes)
		},
		dispose() {
			disposed = true
			stopRoutes?.()
			stop?.()
		},
	}
	controlsByStore.set(store, controls)
	attachCapability(store, {
		name: 'snapshotPersist',
		setup(_store, context) {
			hasManagedOwner = true
			return context.isServer ? undefined : (stop ?? start(context))
		},
		observe(_store, context) {
			return context.isServer ? undefined : startRoutes(context)
		},
	})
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
