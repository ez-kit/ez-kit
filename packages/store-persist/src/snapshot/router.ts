import { createElement, Fragment, useEffect, useLayoutEffect } from 'react'

import { resolveParser } from '../codecs/auto'
import { UrlHistory } from '../url/adapter'

import { connectSnapshotPersistence } from './lifecycle'
import { copyState, equalValue } from './state'

import type { PersistBinding } from './storage'
import type { FieldDescriptor, SyncReadSourcePort } from '../types'
import type { StorePort } from '@ez-kit/store-core'
import type { ReactNode } from 'react'

const useRouteEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type RouterPersistProps<Store extends object, State extends object> = {
	store: Store
	params: readonly Extract<keyof State, string>[]
	defaults?: Partial<State>
	history?: 'push' | 'replace'
	children?: ReactNode
}

export function createReactRouterPersistProvider<Store extends object, State extends object>(
	usePort: () => SyncReadSourcePort,
	port: StorePort<Store>,
	getInitialState: (store: Store) => State,
) {
	const defaultsByStore = new WeakMap<Store, State>()

	return function ReactRouterPersistProvider({
		store,
		params,
		defaults,
		history = 'replace',
		children,
	}: Omit<RouterPersistProps<Store, State>, 'params'> & { params: readonly string[] }) {
		const url = usePort()
		const fieldsKey = JSON.stringify(params)
		useRouteEffect(() => {
			let original = defaultsByStore.get(store)
			if (!original) {
				original = copyState(getInitialState(store)) as State
				defaultsByStore.set(store, original)
			}
			const initial = { ...original, ...defaults }
			const keys = [...new Set(JSON.parse(fieldsKey) as string[])]
			const fields: FieldDescriptor[] = keys.map((key) => ({
				path: [key],
				key,
				parser: resolveParser(Reflect.get(initial, key), key),
			}))
			const select = (state: State): Record<string, unknown> =>
				Object.fromEntries(keys.map((key) => [key, Reflect.get(state, key)]))
			const storage: PersistBinding<Record<string, unknown>> = {
				read() {
					const params = url.get()
					const state = select(initial)
					for (const { key, parser } of fields) {
						if (key === undefined) continue
						const raw = params.get(key)
						if (raw === undefined) continue
						try {
							state[key] = parser.parse(raw)
						} catch {
							// Invalid query input leaves that field at its initial value.
						}
					}
					return { state }
				},
				write({ state }) {
					const previous = url.get()
					const desired = new Map<string, string>()
					const removed: string[] = []
					for (const { key, parser } of fields) {
						if (key === undefined) continue
						const value = state[key]
						const encoded = equalValue(value, Reflect.get(initial, key))
							? null
							: parser.stringify
								? parser.stringify(value)
								: String(value)
						if (encoded === null) {
							if (previous.has(key)) removed.push(key)
						} else if (previous.get(key) !== encoded) desired.set(key, encoded)
					}
					if (desired.size || removed.length)
						return url.set(desired, {
							fields,
							diff: { set: [...desired.keys()], removed },
							meta: { history: history === 'push' ? UrlHistory.Push : UrlHistory.Replace },
						})
				},
				remove: () =>
					url.set(new Map(), { fields, diff: { set: [], removed: keys }, meta: { history: UrlHistory.Replace } }),
				...(url.subscribe ? { subscribe: url.subscribe } : {}),
			}
			return connectSnapshotPersistence(store, port, initial, {
				storage,
				partialize: select,
				priority: Number.POSITIVE_INFINITY,
				source: 'url',
			})
		}, [defaults, fieldsKey, history, store, url])
		return createElement(Fragment, null, children)
	}
}
