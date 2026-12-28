'use client'

import { extendServiceRegistry } from '@ez-kit/store-core'
import { ServicesProvider, useServices } from '@ez-kit/store-core/react'
import { useMemo } from 'react'

import { createRouterQueryBridge, routerQueryService, routerRenderQueryService } from '../snapshot/router'

import { useNavigationEffect, useRouterQueryPort } from './use-router-query-port'

import type { PropsWithChildren } from 'react'

export function ReactRouterPersistProvider({ children }: PropsWithChildren) {
	const parent = useServices()
	const { port, renderLocation, getPathname, getLocationKey, isHistoryTraversal, readQuery, canWrite, subscribeOwn } =
		useRouterQueryPort()
	const bridge = useMemo(
		() =>
			createRouterQueryBridge(port, getPathname, isHistoryTraversal, getLocationKey, readQuery, canWrite, subscribeOwn),
		[port, getPathname, getLocationKey, isHistoryTraversal, readQuery, canWrite, subscribeOwn],
	)
	const registry = useMemo(() => extendServiceRegistry(parent, [[routerQueryService, bridge]]), [parent, bridge])
	const { pathname, search, isHistoryTraversal: traversal } = renderLocation
	const renderServices = useMemo(
		() =>
			extendServiceRegistry(registry, [
				[routerRenderQueryService, { pathname, search, isHistoryTraversal: traversal }],
			]),
		[registry, pathname, search, traversal],
	)
	useNavigationEffect(() => bridge.subscribe(), [bridge])
	return (
		<ServicesProvider
			registry={registry}
			renderServices={renderServices}
		>
			{children}
		</ServicesProvider>
	)
}

export { createSearchParamsStorage, type SearchParamsStorageOptions } from '../snapshot/router'
