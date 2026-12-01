import { attachCapability, isManagedStoreConstruction, serializeStoreId } from '@ez-kit/store-core'

import { createSnapshotController } from './controller'

import type { SnapshotHandle, SnapshotPersistOptions } from './controller'
import type { StoreId, StorePort } from '@ez-kit/store-core'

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
const attachedSources = new WeakMap<object, Map<string, SnapshotHandle>>()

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
		.sort((left, right) => (right.options.priority ?? 0) - (left.options.priority ?? 0))
	const sources = Object.fromEntries(
		entries.map(({ options, controller }) => [options.source ?? options.name ?? 'default', controller.handle]),
	)
	const first = entries[0]
	if (!first || new Set(Object.keys(sources)).size !== entries.length)
		throw new Error('Persistence sources must be unique')

	let stop: (() => void) | undefined
	let disposed = false
	let hasManagedOwner = isManagedStoreConstruction()

	function start(id?: StoreId) {
		if (disposed) return undefined
		const cleanups: (() => void)[] = []
		try {
			const starts: (() => void)[] = []
			for (const { options, controller } of entries) {
				const binding = controller.prepare(snapshotStorageKey(options.name ?? '', id))
				cleanups.push(binding.dispose)
				starts.push(binding.start)
			}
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

	const controls: SnapshotControls = {
		...first.controller.handle,
		get sources() {
			return { ...sources, ...Object.fromEntries(attachedSources.get(store) ?? []) }
		},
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
			stop?.()
		},
	}
	controlsByStore.set(store, controls)
	attachCapability(store, {
		name: 'snapshotPersist',
		setup(_store, context) {
			hasManagedOwner = true
			return context.isServer
				? undefined
				: (stop ??
						start(
							context.cached || context.id.path.length > 0 || context.id.id !== 'singleton' ? context.id : undefined,
						))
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

/** A route or another provider can own a separate connection to an existing store. */
export function connectSnapshotPersistence<Store extends object, State extends object, Value extends object>(
	store: Store,
	port: StorePort<Store>,
	input: State,
	options: SnapshotPersistOptions<State, Value>,
): () => void {
	const source = options.source ?? options.name ?? 'default'
	const controls = controlsByStore.get(store)
	let active = attachedSources.get(store)
	if (!active) {
		active = new Map()
		attachedSources.set(store, active)
	}
	if (Object.hasOwn(controls?.sources ?? {}, source) || active.has(source))
		throw new Error('Persistence source is already connected: ' + source)
	const controller = createSnapshotController(store, port, options, input, ownersFor(store), true)
	const binding = controller.prepare(options.name ?? '')
	const sources = active
	sources.set(source, controller.handle)
	binding.start()
	return () => {
		sources.delete(source)
		binding.dispose()
	}
}
