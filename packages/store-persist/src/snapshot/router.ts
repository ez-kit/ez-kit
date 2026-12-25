import { serviceKey } from '@ez-kit/store-core'
import { matchPath } from 'react-router'

import { resolveParser } from '../codecs/auto'
import { SourceMutationCancelledError } from '../source-errors'

import { copyState, equalValue } from './state'

import type { PersistBinding, RouteSnapshotStorage } from './storage'
import type { QueryPort } from '../url/adapter'

type QueryConnection = {
	keys: readonly string[]
	matches: (pathname: string) => boolean
	activate: (assertActive: () => void) => () => void
	notify: () => void
	close?: () => void
	signature?: string
	pathname?: string
}

export function createRouterQueryBridge(
	port: QueryPort,
	getPathname: () => string,
	isHistoryTraversal: () => boolean,
	readQuery: () => ReadonlyMap<string, string>,
	canWrite: () => boolean,
	subscribeOwn: (listener: () => void) => () => void,
) {
	const entries = new Set<QueryConnection>()
	const owners = new Map<string, QueryConnection>()

	function signature(entry: QueryConnection): string {
		const query = readQuery()
		return JSON.stringify(entry.keys.map((key) => query.get(key)))
	}

	function disconnect(entry: QueryConnection): void {
		const close = entry.close
		delete entry.close
		for (const key of entry.keys) if (owners.get(key) === entry) owners.delete(key)
		close?.()
	}

	function connect(entry: QueryConnection, pathname: string): void {
		for (const key of entry.keys) {
			const owner = owners.get(key)
			if (!owner) continue
			if (owner.matches(pathname))
				throw new Error(`Multiple active URL persistence sources own query parameter "${key}"`)
			disconnect(owner)
		}
		for (const key of entry.keys) owners.set(key, entry)
		try {
			entry.pathname = pathname
			entry.signature = signature(entry)
			const close = entry.activate(() => {
				if (!canWrite() || !entry.matches(getPathname()) || entry.keys.some((key) => owners.get(key) !== entry))
					throw new SourceMutationCancelledError()
			})
			if (entries.has(entry)) entry.close = close
			else close()
		} catch (error) {
			disconnect(entry)
			throw error
		}
	}

	function onNavigation(): void {
		const pathname = getPathname()
		for (const entry of [...entries]) if (!entry.matches(pathname)) disconnect(entry)
		for (const entry of [...entries]) {
			if (!entries.has(entry) || !entry.matches(pathname)) continue
			if (!entry.close) {
				connect(entry, pathname)
				continue
			}
			const next = signature(entry)
			if (entry.signature === next && entry.pathname === pathname) continue
			entry.signature = next
			entry.pathname = pathname
			entry.notify()
		}
	}

	return {
		port,
		isHistoryTraversal,
		readQuery,
		subscribe() {
			const external = port.subscribe(onNavigation)
			const own = subscribeOwn(() => {
				for (const entry of entries) if (entry.close) entry.signature = signature(entry)
			})
			return () => {
				external()
				own()
			}
		},
		register(
			keys: readonly string[],
			activeWhen: string | undefined,
			activate: QueryConnection['activate'],
			notify: QueryConnection['notify'],
		) {
			const pathname = getPathname()
			const matches =
				activeWhen === undefined
					? (next: string) => pathname === next
					: (next: string) => matchPath(activeWhen, next) !== null
			const entry = { keys, matches, activate, notify }
			entries.add(entry)
			try {
				if (matches(pathname)) connect(entry, pathname)
			} catch (error) {
				entries.delete(entry)
				throw error
			}
			return () => {
				entries.delete(entry)
				disconnect(entry)
			}
		},
	}
}

export const routerQueryService = serviceKey<ReturnType<typeof createRouterQueryBridge>>('ez-kit/router-query')

export type SearchParamsStorageOptions = {
	/** An explicit React Router path pattern for a store mounted above several routes. */
	activeWhen?: string
	history?: 'push' | 'replace'
	/** On connection without any selected parameters, use initial values (default) or publish the current store. Back/Forward always reads the URL. */
	restoreBehavior?: 'initial' | 'store'
}

export function createSearchParamsStorage({
	activeWhen,
	history = 'replace',
	restoreBehavior = 'initial',
}: SearchParamsStorageOptions = {}): RouteSnapshotStorage {
	return {
		kind: 'route-query',
		connect(services, initial, activate) {
			const router = services.safeGet(routerQueryService)
			if (!router)
				throw new Error('Mount ReactRouterPersistProvider inside your React Router and above the store Provider')
			const { port, readQuery } = router
			const keys = Object.keys(initial)
			const fields = keys.map((key) => ({
				key,
				parser: resolveParser(initial[key], key),
			}))
			let notify: (() => void) | undefined
			return router.register(
				keys,
				activeWhen,
				(assertActive) => {
					function write(state: Record<string, unknown>, mode: 'push' | 'replace') {
						assertActive()
						const previous = port.get()
						const patch = new Map<string, string | null>()
						for (const { key, parser } of fields) {
							const value = state[key]
							const encoded = equalValue(value, initial[key]) ? null : parser.stringify(value)
							if (previous.get(key) !== (encoded ?? undefined)) patch.set(key, encoded)
						}
						if (patch.size) return port.set(patch, mode)
					}
					const storage: PersistBinding<Record<string, unknown>> = {
						read() {
							const params = readQuery()
							const state = copyState(initial)
							for (const { key, parser } of fields) {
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
						write: ({ state }) => write(state, history),
						remove() {
							assertActive()
							const existing = port.get()
							const patch = new Map(keys.filter((key) => existing.has(key)).map((key) => [key, null]))
							if (patch.size) return port.set(patch, history)
						},
						subscribe(listener) {
							notify = listener
							return () => {
								if (notify === listener) notify = undefined
							}
						},
					}
					if (restoreBehavior === 'store' && !router.isHistoryTraversal()) {
						const params = readQuery()
						if (!keys.some((key) => params.has(key)))
							return activate(storage, ({ state }) => write(state as Record<string, unknown>, 'replace'))
					}
					return activate(storage)
				},
				() => notify?.(),
			)
		},
	}
}
