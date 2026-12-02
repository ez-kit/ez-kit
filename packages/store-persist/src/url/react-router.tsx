'use client'

import { extendServiceRegistry } from '@ez-kit/store-core'
import { ServicesProvider, useServices } from '@ez-kit/store-core/react'
import { useCallback, useContext, useEffect, useInsertionEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { NavigationType, useLocation, useNavigate, useNavigationType } from 'react-router'

import { createRouterQueryBridge, routerQueryService } from '../snapshot/router'

import { createUrlPort, URL_SOURCE, UrlHistory, urlMetaMerge } from './adapter'
import {
	acknowledgeNavigation,
	DataRouterContext,
	DataRouterStateContext,
	historyNavigator,
	NavigationContext,
	observableRouter,
} from './react-router-navigation'

import type { RenderScopedAdapter } from '../provider'
import type { SyncReadSourcePort } from '../types'
import type { PropsWithChildren } from 'react'

const useNavigationEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
/** Render-scoped URL adapter for react-router v6/v7 (BrowserRouter / data routers). */
export const reactRouterAdapter = {
	source: URL_SOURCE,
	mergeMeta: urlMetaMerge,
	defaultMeta: { history: UrlHistory.Replace },

	usePort() {
		const location = useLocation()
		const navigate = useNavigate()
		const dataRouter = observableRouter(useContext(DataRouterContext), useContext(DataRouterStateContext))
		const navigationType = useNavigationType()
		const navigator = historyNavigator(useContext(NavigationContext))
		const ownNavigations = useRef<string[]>([])
		const listeners = useRef(new Set<() => void>())
		const ownListeners = useRef(new Set<() => void>())
		const previousLocation = useRef(location.key)
		useNavigationEffect(() => {
			if (previousLocation.current === location.key) return
			previousLocation.current = location.key
			const acknowledged = ownNavigations.current.indexOf(location.key)
			if (navigationType !== NavigationType.Pop && acknowledged >= 0) {
				ownNavigations.current.splice(0, acknowledged + 1)
				for (const listener of [...ownListeners.current]) listener()
				return
			}
			ownNavigations.current.length = 0
			for (const listener of [...listeners.current]) listener()
		}, [location.key, location.state, navigationType])
		const snapshot = { location, navigate, dataRouter, navigator }
		const renderSnapshot = useRef(snapshot)
		renderSnapshot.current = snapshot
		const committed = useRef(snapshot)
		const commitListeners = useRef(new Set<(mounted: boolean) => void>())
		useInsertionEffect(() => {
			committed.current = snapshot
			for (const listener of [...commitListeners.current]) listener(true)
		})
		useInsertionEffect(
			() => () => {
				for (const listener of [...commitListeners.current]) listener(false)
			},
			[],
		)

		const portRef = useRef<SyncReadSourcePort | null>(null)
		portRef.current ??= createUrlPort({
			read: () => new URLSearchParams(committed.current.location.search),
			readRender: () => new URLSearchParams(renderSnapshot.current.location.search),
			subscribe: (onNavigate) => {
				listeners.current.add(onNavigate)
				return () => {
					listeners.current.delete(onNavigate)
				}
			},
			commit: (next, history) => {
				const ownedKeys = new Set<string>()
				const own = (key: string): void => {
					ownedKeys.add(key)
					ownNavigations.current.push(key)
				}
				const current = committed.current
				const query = next.toString()
				const state: unknown = current.location.state
				const target = {
					pathname: current.location.pathname,
					search: query ? `?${query}` : '',
					hash: current.location.hash,
				}
				const options = {
					replace: history === UrlHistory.Replace,
					state,
				}
				const fail = (error: unknown): never => {
					ownNavigations.current = ownNavigations.current.filter((key) => !ownedKeys.has(key))
					throw error
				}
				try {
					if (current.dataRouter)
						return acknowledgeNavigation(current.dataRouter, target, options, own, {
							get: () => committed.current.location,
							subscribe: (listener) => {
								commitListeners.current.add(listener)
								return () => {
									commitListeners.current.delete(listener)
								}
							},
						}).catch(fail)
					if (!current.navigator)
						throw new Error(
							'[ez-kit/store-persist] React Router navigation identity requires an observable navigator location',
						)
					const previous = current.navigator.location.key
					const result = current.navigate(target, options)
					const key = current.navigator.location.key
					if (key === previous)
						throw new Error('[ez-kit/store-persist] React Router navigation did not publish a location key')
					own(key)
					if (result !== undefined) return Promise.resolve(result).catch(fail)
				} catch (error) {
					fail(error)
				}
			},
		})

		const getPathname = useCallback(() => committed.current.location.pathname, [])
		const readQuery = useCallback(() => new Map(new URLSearchParams(committed.current.location.search)), [])
		const canWrite = useCallback(() => {
			const current = committed.current
			const latest = current.dataRouter
				? (current.dataRouter.state.navigation.location ?? current.dataRouter.state.location)
				: current.navigator?.location
			return !latest || latest.key === current.location.key || ownNavigations.current.includes(latest.key)
		}, [])
		const subscribeOwn = useCallback((listener: () => void) => {
			const listeners = ownListeners.current
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		}, [])
		return {
			port: portRef.current,
			getPathname,
			readQuery,
			canWrite,
			subscribeOwn,
			changeKey: JSON.stringify([location.key, location.search]),
		}
	},
} satisfies RenderScopedAdapter

export function ReactRouterPersistProvider({ children }: PropsWithChildren) {
	const parent = useServices()
	const { port, getPathname, readQuery, canWrite, subscribeOwn } = reactRouterAdapter.usePort()
	const bridge = useMemo(
		() => createRouterQueryBridge(port, getPathname, readQuery, canWrite, subscribeOwn),
		[port, getPathname, readQuery, canWrite, subscribeOwn],
	)
	const registry = useMemo(() => extendServiceRegistry(parent, [[routerQueryService, bridge]]), [parent, bridge])
	useNavigationEffect(() => bridge.subscribe(), [bridge])
	return <ServicesProvider registry={registry}>{children}</ServicesProvider>
}

export { createSearchParamsStorage, type SearchParamsStorageOptions } from '../snapshot/router'
