'use client'

import { useCallback, useContext, useEffect, useInsertionEffect, useLayoutEffect, useRef } from 'react'
import { NavigationType, useLocation, useNavigate, useNavigationType } from 'react-router'

import { SourceMutationCancelledError } from '../source-errors'

import { createUrlPort } from './adapter'
import {
	acknowledgeNavigation,
	DataRouterContext,
	DataRouterStateContext,
	historyNavigator,
	NavigationContext,
	observableRouter,
} from './react-router-navigation'

import type { QueryPort } from './adapter'

export const useNavigationEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useRouterQueryPort() {
	const location = useLocation()
	const navigate = useNavigate()
	const dataRouter = observableRouter(useContext(DataRouterContext), useContext(DataRouterStateContext))
	const navigationType = useNavigationType()
	const navigator = historyNavigator(useContext(NavigationContext))
	const ownNavigations = useRef<string[]>([])
	const listeners = useRef(new Set<() => void>())
	const ownListeners = useRef(new Set<() => void>())
	// Basic routers publish a history key synchronously, before React reads it.
	const basicTarget = useRef<{ key: string; search: string } | undefined>(undefined)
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
	const historyTraversal = useRef(false)
	const snapshot = { location, navigate, dataRouter, navigator }
	const committed = useRef(snapshot)
	const commitListeners = useRef(new Set<(mounted: boolean) => void>())
	useInsertionEffect(() => {
		// React Router also reports POP for the initial location.
		if (committed.current.location.key !== location.key)
			historyTraversal.current = navigationType === NavigationType.Pop
		if (basicTarget.current?.key === location.key) basicTarget.current = undefined
		committed.current = snapshot
		for (const listener of [...commitListeners.current]) listener(true)
	})
	useInsertionEffect(
		() => () => {
			for (const listener of [...commitListeners.current]) listener(false)
		},
		[],
	)

	const canWrite = useCallback(() => {
		const current = committed.current
		for (const blocker of current.dataRouter?.state.blockers.values() ?? []) {
			if (blocker.state === 'blocked' && blocker.location && !ownNavigations.current.includes(blocker.location.key))
				return false
		}
		const latest = current.dataRouter
			? (current.dataRouter.state.navigation.location ?? current.dataRouter.state.location)
			: current.navigator?.location
		return !latest || latest.key === current.location.key || ownNavigations.current.includes(latest.key)
	}, [])
	const portRef = useRef<QueryPort | null>(null)
	portRef.current ??= createUrlPort({
		read: () => {
			const current = committed.current
			const accepted = current.dataRouter?.state.location
			if (accepted && ownNavigations.current.includes(accepted.key)) return new URLSearchParams(accepted.search)
			const target = basicTarget.current
			return new URLSearchParams(
				target && current.navigator?.location.key === target.key ? target.search : current.location.search,
			)
		},
		pending: () => {
			const router = committed.current.dataRouter
			if (!router) return false
			const owns = (key?: string) => !!key && ownNavigations.current.includes(key)
			return (
				owns(router.state.navigation.location?.key) ||
				[...router.state.blockers.values()].some((b) => b.state === 'blocked' && owns(b.location?.key))
			)
		},
		subscribe: (onNavigate) => {
			listeners.current.add(onNavigate)
			return () => {
				listeners.current.delete(onNavigate)
			}
		},
		commit: (next, history) => {
			if (!canWrite()) throw new SourceMutationCancelledError()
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
				replace: history === 'replace',
				state,
			}
			const fail = (error: unknown): never => {
				ownNavigations.current = ownNavigations.current.filter((key) => !ownedKeys.has(key))
				throw error
			}
			try {
				if (current.dataRouter) {
					return acknowledgeNavigation(current.dataRouter, target, options, own, {
						get: () => committed.current.location,
						subscribe: (listener) => {
							commitListeners.current.add(listener)
							return () => {
								commitListeners.current.delete(listener)
							}
						},
					}).catch(fail)
				}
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
				basicTarget.current = { key, search: target.search }
				if (result !== undefined) return Promise.resolve(result).catch(fail)
			} catch (error) {
				fail(error)
			}
		},
	})

	const isHistoryTraversal = useCallback(() => historyTraversal.current, [])
	const getPathname = useCallback(() => committed.current.location.pathname, [])
	const getLocationKey = useCallback(() => committed.current.location.key, [])

	const readQuery = useCallback(() => {
		const { search } = committed.current.location
		return new Map(new URLSearchParams(search))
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
		renderLocation: {
			key: location.key,
			pathname: location.pathname,
			search: location.search,
			// React Router reports POP for the initial location too. A changed key distinguishes an actual traversal.
			isHistoryTraversal:
				committed.current.location.key !== location.key
					? navigationType === NavigationType.Pop
					: historyTraversal.current,
		},
		getPathname,
		getLocationKey,
		isHistoryTraversal,
		readQuery,
		canWrite,
		subscribeOwn,
	}
}
