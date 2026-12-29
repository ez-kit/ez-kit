'use client'

import { extendServiceRegistry } from '@ez-kit/store-core'
import { ServicesProvider, useServices } from '@ez-kit/store-core/react'
import { useMemo, useState } from 'react'

import { createRouterQueryBridge, routerQueryService, routerRenderQueryService } from '../snapshot/router'

import { NavigationPending, ParentBoundary } from './url-boundary'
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
	const { key, pathname, search, isHistoryTraversal: traversal } = renderLocation
	const renderServices = useMemo(
		() =>
			extendServiceRegistry(registry, [
				[routerRenderQueryService, { key, pathname, search, isHistoryTraversal: traversal }],
			]),
		[registry, key, pathname, search, traversal],
	)
	useNavigationEffect(() => bridge.subscribe(), [bridge])
	// The port reconciles all surviving owners in its layout effect. Publish the
	// destination to their readers together, regardless of provider depth.
	const [published, setPublished] = useState(renderLocation.key)
	const pending = published !== renderLocation.key
	useNavigationEffect(() => {
		if (pending) setPublished(renderLocation.key)
	}, [pending, renderLocation.key])
	return (
		<ServicesProvider
			registry={registry}
			renderServices={renderServices}
		>
			<NavigationPending.Provider value={pending}>
				<ParentBoundary.Provider value={null}>{children}</ParentBoundary.Provider>
			</NavigationPending.Provider>
		</ServicesProvider>
	)
}

export { createSearchParamsStorage, type SearchParamsStorageOptions } from '../snapshot/router'
