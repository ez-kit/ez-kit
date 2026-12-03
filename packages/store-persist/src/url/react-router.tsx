'use client'

import { extendServiceRegistry } from '@ez-kit/store-core'
import { ServicesProvider, useServices } from '@ez-kit/store-core/react'
import { useMemo } from 'react'

import { createRouterQueryBridge, routerQueryService } from '../snapshot/router'

import { useNavigationEffect, useRouterQueryPort } from './use-router-query-port'

import type { PropsWithChildren } from 'react'

export function ReactRouterPersistProvider({ children }: PropsWithChildren) {
	const parent = useServices()
	const { port, getPathname, readQuery, canWrite, subscribeOwn } = useRouterQueryPort()
	const bridge = useMemo(
		() => createRouterQueryBridge(port, getPathname, readQuery, canWrite, subscribeOwn),
		[port, getPathname, readQuery, canWrite, subscribeOwn],
	)
	const registry = useMemo(() => extendServiceRegistry(parent, [[routerQueryService, bridge]]), [parent, bridge])
	useNavigationEffect(() => bridge.subscribe(), [bridge])
	return <ServicesProvider registry={registry}>{children}</ServicesProvider>
}

export { createSearchParamsStorage, type SearchParamsStorageOptions } from '../snapshot/router'
