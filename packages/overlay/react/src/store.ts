import { createContextStore } from '@ez-kit/zu-store'
import { createElement } from 'react'
import { createStore } from 'zustand/vanilla'

import { definitionBrand } from './types'

import type {
	CloseReason,
	InlineOptions,
	InlineRenderOptions,
	OpenOptions,
	OverlayApi,
	OverlayControls,
	OverlayDefinition,
	OverlayHandle,
	OverlayResult,
	OverlaySession,
	Patch,
	ReturnFocus,
} from './types'
import type { ComponentType, ReactNode } from 'react'

type Outcome = OverlayResult<unknown>

type OverlayRecord = {
	definition: object | undefined
	isOpen: boolean
	data: object
	render: (data: object, isOpen: boolean) => ReactNode
	close: (reason?: CloseReason) => void
	resolve: (value: unknown) => void
	onExited: () => void
}

export type FocusTargets = {
	preferred: ReturnFocus | undefined
	opener: HTMLElement | null
	fallback: ReturnFocus | undefined
}

type Adapter = {
	timeout: number
	restoreFocus(targets: FocusTargets): void
}

type InstanceResources = {
	settleResult(outcome: Outcome): void
	settleClosed(): void
	committed: boolean
	timeout: ReturnType<typeof setTimeout> | undefined
	explicitTimeout: number | undefined
	adapter: Adapter | undefined
	opener: HTMLElement | null
	returnFocus: ReturnFocus | undefined
}

type OverlayState = {
	ids: readonly string[]
	entries: ReadonlyMap<string, OverlayRecord>
	api: OverlayApi
}

function captureOpener(): HTMLElement | null {
	let active = document.activeElement
	while (active?.localName === 'iframe') {
		const nested = (active as HTMLIFrameElement).contentDocument?.activeElement
		if (!nested) break
		active = nested
	}
	const view = active?.ownerDocument.defaultView
	return view && active instanceof view.HTMLElement ? active : null
}

function deferred<T>() {
	let settle!: (value: T) => void
	const promise = new Promise<T>((resolve) => {
		settle = resolve
	})
	return { promise, settle }
}

function createOverlayStore() {
	const resources = new Map<string, InstanceResources>()
	const pendingRemoval = new Map<string, InstanceResources>()
	let counter = 0
	let disposed = false
	let unmounting = false
	let focusBatch: { ids: Set<string>; firstId: number; restore: () => void } | undefined
	let owner: object | undefined
	let providerFocus: ReturnFocus | undefined

	const store = createStore<OverlayState>()(() => ({
		ids: [],
		entries: new Map(),
		api: { open, closeAll },
	}))

	function isDisposed() {
		return disposed || unmounting
	}

	function getRecord(id: string) {
		return store.getState().entries.get(id)
	}

	function remove(id: string) {
		const instance = resources.get(id)
		if (!instance) return

		clearTimeout(instance.timeout)
		resources.delete(id)
		pendingRemoval.set(id, instance)

		const { ids, entries } = store.getState()
		const remaining = new Map(entries)
		remaining.delete(id)
		store.setState({ ids: ids.filter((entry) => entry !== id), entries: remaining })
	}

	function writeRecord(id: string, record: OverlayRecord) {
		const entries = new Map(store.getState().entries)
		entries.set(id, record)
		store.setState({ entries })
	}

	function complete(id: string, outcome: Outcome) {
		if (isDisposed()) return
		const record = getRecord(id)
		const instance = resources.get(id)
		if (!record?.isOpen || !instance) return

		instance.settleResult(outcome)
		writeRecord(id, { ...record, isOpen: false })

		// A synchronous subscriber can acknowledge exit during the write.
		if (!resources.has(id)) return
		const delay = instance.explicitTimeout ?? instance.adapter?.timeout ?? 0
		if (!instance.committed || delay === 0 || (outcome.status === 'dismissed' && outcome.reason === 'render-error')) {
			remove(id)
			return
		}
		const scheduleExit = (remaining: number) => {
			// Browsers and Node coerce larger delays to a short timeout.
			const slice = Math.min(remaining, 2_147_483_647)
			instance.timeout = setTimeout(() => {
				if (remaining > slice) {
					scheduleExit(remaining - slice)
					return
				}
				if (process.env.NODE_ENV !== 'production') {
					console.warn(`[@ez-kit/overlay-react] Overlay ${id} exceeded its exit timeout (${String(delay)} ms).`)
				}
				remove(id)
			}, slice)
		}
		scheduleExit(delay)
	}

	function restore(instance: InstanceResources, adapter = instance.adapter) {
		adapter?.restoreFocus({
			preferred: instance.returnFocus,
			opener: instance.opener,
			fallback: providerFocus,
		})
	}

	function batchFocus(ids: Iterable<string>) {
		for (const id of ids) {
			const instance = resources.get(id) ?? pendingRemoval.get(id)
			if (!instance?.adapter) continue
			const adapter = instance.adapter
			focusBatch ??= {
				ids: new Set(),
				firstId: Number(id),
				restore: () => {
					restore(instance, adapter)
				},
			}
			focusBatch.ids.add(id)
			if (Number(id) < focusBatch.firstId) {
				focusBatch.firstId = Number(id)
				focusBatch.restore = () => {
					restore(instance, adapter)
				}
			}
		}
	}

	function finishRemoval(id: string, instance: InstanceResources) {
		instance.settleClosed()
		if (!focusBatch?.ids.delete(id)) {
			restore(instance)
			return
		}
		if (focusBatch.ids.size === 0) {
			const restoreBatch = focusBatch.restore
			focusBatch = undefined
			restoreBatch()
		}
	}

	function closeAll(reason: CloseReason = 'programmatic') {
		if (isDisposed()) return
		const ids = store.getState().ids
		batchFocus([...pendingRemoval.keys(), ...ids])
		for (const id of [...ids].reverse()) {
			complete(id, { status: 'dismissed', reason })
		}
	}

	function open<Data extends object, Result>(
		definition: OverlayDefinition<Data, Result>,
		props: NoInfer<Data>,
		options?: OpenOptions,
	): OverlayHandle<Data, Result>
	function open<Data extends object>(
		component: ComponentType<Data>,
		props: NoInfer<Data>,
		options?: OpenOptions,
	): OverlayHandle<Data, unknown>
	function open<Data extends object, Result = void>(options: InlineOptions<Data, Result>): OverlayHandle<Data, Result>
	function open<Result = void>(
		input: ((controls: OverlayControls<Result>) => ReactNode) | InlineRenderOptions<Result>,
	): OverlaySession<Result>
	function open<Data extends object, Result>(
		input:
			| OverlayDefinition<Data, Result>
			| InlineOptions<Data, Result>
			| InlineRenderOptions<Result>
			| ComponentType<Data>
			| ((controls: OverlayControls<Result>) => ReactNode),
		props?: Data,
		options?: OpenOptions,
	): OverlaySession<unknown> | OverlayHandle<Data, unknown> {
		if (isDisposed()) throw new Error('[@ez-kit/overlay-react] Cannot open after OverlayProvider has unmounted.')
		if (typeof document === 'undefined') throw new Error('[@ez-kit/overlay-react] Cannot open during server rendering.')

		if (definitionBrand in input) {
			if (props === undefined) throw new TypeError('[@ez-kit/overlay-react] Opening a definition requires props.')
			return createInstance(props, input[definitionBrand], options, true, input)
		}
		if (props !== undefined) {
			const component = input as ComponentType<Data>
			return createInstance(props, (current) => createElement(component, current), options, true)
		}
		if (typeof input === 'function') {
			const render = input as (controls: OverlayControls<Result>) => ReactNode
			return createInstance<object, Result>({}, (_, controls) => render(controls), undefined, false)
		}
		if ('data' in input) {
			const { data, render, ...inlineOptions } = input
			return createInstance(data, (current, controls) => render({ ...controls, data: current }), inlineOptions, true)
		}
		const { render, ...inlineOptions } = input
		return createInstance<object, Result>({}, (_, controls) => render(controls), inlineOptions, false)
	}

	function instanceCommands<Data extends object>(id: string) {
		function close(reason: CloseReason = 'programmatic') {
			complete(id, { status: 'dismissed', reason })
		}
		function resolve(value: unknown) {
			complete(id, { status: 'resolved', value })
		}
		function onExited() {
			if (!isDisposed() && getRecord(id)?.isOpen === false) remove(id)
		}
		function update(patch: Patch<Data>) {
			if (isDisposed()) return
			const record = getRecord(id)
			if (!record?.isOpen) return
			const changes = typeof patch === 'function' ? patch(record.data as Data) : patch
			// A functional updater can itself issue commands.
			const current = getRecord(id)
			if (isDisposed() || !current?.isOpen) return
			writeRecord(id, { ...current, data: { ...current.data, ...changes } })
		}

		return { close, resolve, onExited, update }
	}

	function createInstance<Data extends object, Result>(
		data: Data,
		render: (data: Readonly<Data>, controls: OverlayControls<Result>) => ReactNode,
		options: OpenOptions | undefined,
		updateable: boolean,
		definition?: object,
	): OverlaySession<Result> | OverlayHandle<Data, Result> {
		const { exitTimeoutMs, returnFocus } = options ?? {}
		if (exitTimeoutMs !== undefined && (!Number.isFinite(exitTimeoutMs) || exitTimeoutMs < 0)) {
			throw new RangeError('[@ez-kit/overlay-react] exitTimeoutMs must be a finite nonnegative number.')
		}

		const id = String(++counter)
		const { promise: result, settle: settleResult } = deferred<OverlayResult<Result>>()
		const { promise: closed, settle: settleClosed } = deferred<undefined>()

		const { close, resolve, onExited, update } = instanceCommands<Data>(id)

		resources.set(id, {
			settleResult: (outcome) => {
				settleResult(outcome as OverlayResult<Result>)
			},
			settleClosed: () => {
				settleClosed(undefined)
			},
			committed: false,
			timeout: undefined,
			explicitTimeout: exitTimeoutMs,
			adapter: undefined,
			opener: captureOpener(),
			returnFocus,
		})
		const { ids, entries } = store.getState()
		const record: OverlayRecord = {
			definition,
			isOpen: true,
			data,
			render: (current, isOpen) => render(current as Data, { close, resolve, onExited, isOpen }),
			close,
			resolve,
			onExited,
		}
		store.setState({ ids: [...ids, id], entries: new Map(entries).set(id, record) })

		const session = { id, close, result, closed }
		return updateable ? { ...session, update } : session
	}

	function dispose() {
		disposed = true
		batchFocus([...pendingRemoval.keys(), ...resources.keys()])
		for (const [id, instance] of resources) {
			clearTimeout(instance.timeout)
			if (getRecord(id)?.isOpen) {
				instance.settleResult({ status: 'dismissed', reason: 'provider-unmounted' })
			}
			finishRemoval(id, instance)
		}
		resources.clear()
		for (const [id, instance] of pendingRemoval) finishRemoval(id, instance)
		providerFocus = undefined
		pendingRemoval.clear()
		store.setState({ ids: [], entries: new Map() })
	}

	return Object.assign(store, {
		mount() {
			const token = {}
			owner = token
			unmounting = false
			return () => {
				unmounting = true
				// Strict Mode reattaches synchronously. An unmounted provider has no new owner.
				queueMicrotask(() => {
					if (owner === token) {
						owner = undefined
						dispose()
					}
				})
			}
		},
		setProviderFocus(fallback: ReturnFocus | undefined) {
			providerFocus = fallback
		},
		markCommitted(id: string) {
			const instance = resources.get(id)
			if (instance) instance.committed = true
		},
		commitRemovals(ids: readonly string[]) {
			for (const [id, instance] of pendingRemoval) {
				if (ids.includes(id)) continue
				pendingRemoval.delete(id)
				finishRemoval(id, instance)
			}
		},
		reportRenderError(id: string) {
			complete(id, { status: 'dismissed', reason: 'render-error' })
			remove(id)
		},
		registerAdapter(id: string, adapter: Adapter) {
			const instance = resources.get(id)
			if (instance) instance.adapter = adapter
			return () => {
				if (instance?.adapter === adapter) instance.adapter = undefined
			}
		},
	})
}

export const overlayStore = /* @__PURE__ */ createContextStore(createOverlayStore, { name: 'OverlayProvider' })
export type OverlayStore = ReturnType<typeof createOverlayStore>
