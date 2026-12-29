import { isPromiseLike } from '../async-value'
import { FutureVersionError, validateVersion } from '../record'

import { applySnapshot, cloneDefault, copyState, dataEntries, equalValue, systemWrites } from './state'
import { isRouteSnapshotStorage } from './storage'

import type { PersistBinding, RouteSnapshotStorage, SnapshotStorage, StoredSnapshot } from './storage'
import type { PersistStatus, RestoreCallOptions, RestoreResult } from '../types'
import type { StorePort } from '@ez-kit/store-core'

type StorageOptions<T extends object> =
	{ name: string; storage: SnapshotStorage<T> } | { name?: never; storage: PersistBinding<T> | RouteSnapshotStorage }

export type SnapshotPersistOptions<State extends object, Value extends object = object> = StorageOptions<Value> & {
	partialize?: (state: State) => Value
	version?: number
	migrate?: (value: unknown, fromVersion: number) => Value | PromiseLike<Value>
	validate?: (value: unknown) => Value
	merge?: (value: Value, state: State) => Partial<State>
	restore?: { timeoutMs?: number | null }
	write?: { throttleMs?: number }
}

export type SnapshotStatusStore = {
	getState(): Readonly<PersistStatus>
	getInitialState(): Readonly<PersistStatus>
	subscribe(listener: (state: Readonly<PersistStatus>, previous: Readonly<PersistStatus>) => void): () => void
}

export type SnapshotHandle = {
	status: SnapshotStatusStore
	restore(options?: RestoreCallOptions): Promise<RestoreResult>
	flush(): Promise<void>
	reset(): Promise<void>
}

const snapshotInitialStatus: Readonly<PersistStatus> = Object.freeze({
	restore: 'idle',
	write: 'idle',
	dirty: false,
	writeBlocked: null,
	error: null,
})

function asError(value: unknown): Error {
	return value instanceof Error ? value : new Error('Persistence operation failed', { cause: value })
}

export function createSnapshotController<Store extends object, State extends object, Value extends object>(
	store: Store,
	port: StorePort<Store>,
	options: SnapshotPersistOptions<State, Value>,
	input: State,
	multipleSources: boolean,
	label: string,
) {
	const authoritative = isRouteSnapshotStorage(options.storage)
	const version = options.version ?? 0
	if (authoritative && version !== 0) throw new Error('URL persistence does not store a schema version')
	validateVersion(version)
	const origin = Symbol(label)
	const listeners = new Set<(status: Readonly<PersistStatus>, previous: Readonly<PersistStatus>) => void>()
	const defaults = copyState(input)
	let lastProjection = copyState(options.partialize?.(input) ?? input)
	const initialSlice = lastProjection
	const selectedDefaults = new Set(Object.keys(initialSlice))
	let restoredKeys: string[] = []
	const dirty = new Map<string, number>()
	let revision = 0
	let status = snapshotInitialStatus
	let last = defaults
	let binding: PersistBinding<Value> | undefined
	let connection = 0
	let readId = 0
	let read: Promise<RestoreResult> | undefined
	let abort: AbortController | undefined
	let timer: ReturnType<typeof setTimeout> | undefined
	let writeTail = Promise.resolve()
	let scheduledRevision = 0
	let resetFence: number | undefined
	let resetOperation: Promise<void> | undefined
	let writeAllowed = false
	type Seed = { data: unknown; projection: Value }
	let renderSeed: Seed | undefined
	// React repeats the same layout effect closure in StrictMode. Real reactivation
	// has a different owner, even when it happens within the same event.
	const connected = authoritative ? new WeakMap<object, Seed>() : undefined

	const fixedFields = authoritative || multipleSources
	const state = () => port.getState(store) as State
	const select = () => {
		const selected = copyState(options.partialize?.(state()) ?? state())
		if (
			fixedFields &&
			(Object.keys(selected).length !== selectedDefaults.size ||
				Object.keys(selected).some((key) => !selectedDefaults.has(key)))
		)
			throw new Error(`Persistence source "${label}" requires a stable set of selected keys`)
		return selected as Value
	}

	function update(patch: Partial<PersistStatus>) {
		const next = { ...status, ...patch, dirty: dirty.size > 0 || resetFence !== undefined }
		if (Object.entries(next).every(([key, value]) => Object.is(Reflect.get(status, key), value))) return
		const previous = status
		status = Object.freeze(next)
		for (const listener of [...listeners]) {
			try {
				listener(next, previous)
			} catch (error) {
				console.error('[ez-kit/store-persist] Status subscriber failed', error)
			}
		}
	}

	function cancelTimer() {
		clearTimeout(timer)
		timer = undefined
	}

	function schedule() {
		if (!binding || !writeAllowed || timer !== undefined || (resetFence === undefined && revision <= scheduledRevision))
			return
		timer = setTimeout(() => {
			timer = undefined
			void enqueue().catch(() => undefined)
		}, options.write?.throttleMs ?? 0)
	}

	function track() {
		const current = copyState(state())
		let selected = multipleSources ? selectedDefaults : undefined
		try {
			if (options.partialize) {
				const projected = select()
				const previous = lastProjection
				lastProjection = projected as Record<string, unknown>
				if (equalValue(previous, projected)) {
					last = current
					return
				}
				if (!selected && !options.merge)
					selected = new Set([...selectedDefaults, ...Object.keys(previous), ...Object.keys(lastProjection)])
			}
		} catch (error) {
			update({ write: 'error', error })
			return
		}
		const applied = systemWrites.get(store)
		const keys = new Set([...Object.keys(last), ...Object.keys(current)])
		for (const key of keys) {
			if ((selected && !selected.has(key)) || equalValue(last[key], current[key])) continue
			if (applied?.some(({ path, value }) => path[0] === key && equalValue(current[key], value))) continue
			dirty.set(key, ++revision)
		}
		last = current
		update({})
		if (dirty.size > 0) schedule()
	}

	function enqueue(remove = resetFence !== undefined, writeOnConnect?: PersistBinding<object>['write']): Promise<void> {
		if (remove && resetOperation) return resetOperation
		const target = binding
		if (!target) return Promise.reject(new Error('Persistence is disconnected'))
		if (!remove && !writeAllowed)
			return Promise.reject(status.error === null ? new Error('Persistence has not restored') : asError(status.error))
		cancelTimer()
		if (!remove && (dirty.size === 0 || (revision <= scheduledRevision && status.write !== 'error'))) return writeTail
		const generation = connection
		const readGeneration = readId
		const fence = remove ? (resetFence ?? revision) : revision
		let value: Value | undefined
		try {
			if (!remove) value = select()
		} catch (error) {
			update({ write: 'error', error })
			return Promise.reject(asError(error))
		}
		scheduledRevision = fence
		update({ write: 'pending' })
		const operation = writeTail
			.catch(() => undefined)
			.then(async () => {
				if (authoritative && (connection !== generation || binding !== target)) return
				if (authoritative && readGeneration !== readId) return
				if (!remove && generation === connection && !writeAllowed)
					throw status.error === null ? new Error('Persistence write is blocked') : asError(status.error)
				if (value && writeOnConnect) await writeOnConnect({ state: value, version }, origin)
				else if (value) await target.write({ state: value, version }, origin)
				else await target.remove(origin)
				if (generation !== connection) return
				if (remove) {
					if (resetFence === fence) resetFence = undefined
					if (readGeneration === readId) writeAllowed = true
				}
				for (const [key, changed] of dirty) if (changed <= fence) dirty.delete(key)
				if (scheduledRevision === fence)
					update({ write: 'idle', ...(readGeneration === readId ? { writeBlocked: null, error: null } : {}) })
				if (dirty.size && !remove) schedule()
			})
		writeTail = operation.catch((error: unknown) => {
			// A route restore has already published the authoritative state. The old
			// promise still rejects, but its failure no longer describes this snapshot.
			if (generation === connection && scheduledRevision === fence && (!authoritative || readGeneration === readId))
				update({ write: 'error', ...(readGeneration === readId ? { error } : {}) })
			throw asError(error)
		})
		if (remove) {
			const removeOperation = writeTail
			resetOperation = removeOperation
			void removeOperation.then(
				() => {
					if (resetOperation === removeOperation) resetOperation = undefined
					if (dirty.size || resetFence !== undefined) schedule()
				},
				() => {
					if (resetOperation === removeOperation) resetOperation = undefined
				},
			)
		}
		return writeTail
	}

	function setValues(
		values: Record<string, unknown>,
		protectedKeys: ReadonlyMap<string, number>,
		isCurrent = () => true,
	) {
		const current = state()
		const writes = dataEntries(values).flatMap(([key, value]) => {
			if (protectedKeys.has(key)) return []
			const existing: unknown = Reflect.get(current, key)
			if (typeof existing === 'function' || equalValue(existing, value)) return []
			const changed = dirty.get(key)
			return [
				{
					path: [key],
					value: cloneDefault(value),
					shouldApply: () => isCurrent() && dirty.get(key) === changed,
				},
			]
		})
		applySnapshot(store, port, writes)
		last = copyState(state())
	}

	function apply(value: Value | null, pendingEdits: ReadonlyMap<string, number>, isCurrent: () => boolean) {
		const reset = Object.fromEntries([...selectedDefaults, ...restoredKeys].map((key) => [key, defaults[key]]))
		const incoming = value === null ? {} : (options.merge?.(value, state()) ?? value)
		const fields = multipleSources
			? selectedDefaults
			: options.partialize && !options.merge
				? new Set([...selectedDefaults, ...dataEntries(select()).map(([key]) => key)])
				: undefined
		const restricted = Object.fromEntries(dataEntries(incoming).filter(([key]) => !fields || fields.has(key)))
		const restored = { ...reset, ...copyState(restricted) }
		restoredKeys = value === null ? [] : Object.keys(restored)
		setValues(restored, new Map([...pendingEdits, ...dirty]), isCurrent)
	}

	function validated(data: unknown): Value {
		const value: unknown = options.validate?.(data) ?? data
		if (value === null || typeof value !== 'object' || Array.isArray(value))
			throw new TypeError('Invalid persistence state')
		return value as Value
	}

	function restore(supplied: RestoreCallOptions = {}, owner?: object): Promise<RestoreResult> {
		const target = binding
		if (!target) return Promise.resolve({ status: 'idle' })
		const thisRead = ++readId
		if (authoritative) {
			dirty.clear()
			update({ write: 'idle' })
		}
		abort?.abort()
		const controller = new AbortController()
		abort = controller
		writeAllowed = false
		cancelTimer()
		update({ restore: 'pending', error: null })
		const current = () => thisRead === readId
		const pendingEdits = new Map(dirty)
		const deadline = supplied.timeoutMs === undefined ? (options.restore?.timeoutMs ?? null) : supplied.timeoutMs
		const failed = (error: unknown, phase: 'error' | 'timeout' = 'error'): RestoreResult => {
			if (current()) {
				update({ restore: phase, writeBlocked: error instanceof FutureVersionError ? 'future-version' : null, error })
			}
			return { status: phase, error }
		}
		const finish = (data: unknown, migrated: boolean, missing = false): RestoreResult => {
			if (!current()) return { status: 'idle' }
			const seed = owner ? (renderSeed ?? connected?.get(owner)) : undefined
			renderSeed = undefined
			if (seed && equalValue(seed.data, data)) {
				// Child layout edits can precede the subscription. Compare only the URL slice,
				// after clearing stale revisions from an earlier connection.
				if (!equalValue(seed.projection, select())) dirty.set('', ++revision)
				if (owner) connected?.set(owner, seed)
			} else {
				apply(missing ? null : validated(data), pendingEdits, current)
				if (owner && current()) connected?.set(owner, { data, projection: select() })
			}
			if (!current()) return { status: 'idle' }
			writeAllowed = true
			if (migrated) dirty.set('', ++revision)
			update({ restore: 'ready', writeBlocked: null, error: null })
			if (dirty.size) schedule()
			return { status: 'ready' }
		}
		function decode(snapshot: StoredSnapshot<Value> | null) {
			if (!current()) return { status: 'idle' } satisfies RestoreResult
			if (snapshot === null) return finish(null, false, true)
			const storedVersion = snapshot.version ?? 0
			validateVersion(storedVersion)
			if (storedVersion > version) throw new FutureVersionError([label])
			if (storedVersion === version) return finish(snapshot.state, false)
			if (!options.migrate) throw new Error('Missing persistence migration')
			const migrated = options.migrate(snapshot.state, storedVersion)
			return isPromiseLike(migrated) ? migrated.then((data) => finish(data, true)) : finish(migrated, true)
		}
		try {
			const snapshot = target.read(controller.signal)
			const result = isPromiseLike(snapshot) ? snapshot.then(decode) : decode(snapshot)
			if (!isPromiseLike(result)) return Promise.resolve(result)
			read = new Promise<RestoreResult>((resolve) => {
				const timeout =
					deadline === null
						? undefined
						: setTimeout(() => {
								const timedOut = failed(new Error('Persistence restore timed out'), 'timeout')
								if (current()) ++readId
								resolve(timedOut)
								controller.abort()
							}, deadline)
				controller.signal.addEventListener(
					'abort',
					() => {
						clearTimeout(timeout)
						resolve({ status: 'idle' })
					},
					{ once: true },
				)
				void Promise.resolve(result)
					.then(resolve, (error: unknown) => {
						resolve(failed(error))
					})
					.finally(() => {
						clearTimeout(timeout)
					})
			})
			return read
		} catch (error) {
			return Promise.resolve(failed(error))
		}
	}

	const handle: SnapshotHandle = {
		status: {
			getState: () => status,
			getInitialState: () => snapshotInitialStatus,
			subscribe(listener) {
				listeners.add(listener)
				return () => {
					listeners.delete(listener)
				}
			},
		},
		restore,
		async flush() {
			if (authoritative && !binding) return
			while (status.restore === 'pending' && read) {
				const pending = read
				await pending
				if (pending === read) break
			}
			if (resetFence !== undefined) await enqueue(true)
			await enqueue(false)
		},
		reset() {
			if (!binding) return Promise.reject(new Error('Persistence is disconnected'))
			++readId
			abort?.abort()
			cancelTimer()
			restoredKeys = []
			dirty.clear()
			resetFence ??= ++revision
			const defaultsForSource = Object.fromEntries([...selectedDefaults].map((key) => [key, defaults[key]]))
			setValues(defaultsForSource, new Map())
			update({ restore: 'ready' })
			return enqueue(true)
		},
	}

	return {
		handle,
		initialSlice,
		seed(data: object) {
			const snapshot = copyState(data)
			apply(validated(data), new Map(), () => true)
			renderSeed = { data: snapshot, projection: select() }
		},
		failConnection: (error: unknown) => {
			update({ restore: 'error', error })
		},
		prepare(
			key: string,
			routeBinding?: PersistBinding<object>,
			writeOnConnect?: PersistBinding<object>['write'],
			owner?: object,
		) {
			if (binding) throw new Error('Persistence is already connected')
			const storage = options.storage
			const target =
				(routeBinding as PersistBinding<Value> | undefined) ??
				('bind' in storage ? storage.bind(key) : isRouteSnapshotStorage(storage) ? undefined : storage)
			if (!target) throw new Error('URL persistence requires a React Router connection')
			if (authoritative) {
				last = copyState(state())
				lastProjection = select() as Record<string, unknown>
			}
			const unsubscribe = port.subscribe(store, () => {
				track()
			})
			binding = target
			track()
			let unsubscribeSource: (() => void) | undefined
			return {
				start: () => {
					try {
						unsubscribeSource = target.subscribe?.((sender) => {
							if (sender !== origin && resetFence === undefined) void restore()
						})
						if (writeOnConnect) {
							renderSeed = undefined
							writeAllowed = true
							dirty.set('', ++revision)
							update({ restore: 'ready', writeBlocked: null, error: null })
							void enqueue(false, writeOnConnect).catch(() => undefined)
						} else void restore({}, owner)
					} catch (error) {
						update({ restore: 'error', error })
					}
				},
				dispose: () => {
					if (!authoritative && writeAllowed && dirty.size) void enqueue().catch(() => undefined)
					++connection
					++readId
					abort?.abort()
					binding = undefined
					writeAllowed = false
					cancelTimer()
					scheduledRevision = 0
					if (authoritative) {
						dirty.clear()
						resetFence = undefined
						resetOperation = undefined
					}
					restoredKeys = []
					unsubscribe()
					unsubscribeSource?.()
					update({ restore: 'idle', write: 'idle', ...(authoritative ? { error: null, writeBlocked: null } : {}) })
				},
			}
		},
	}
}
