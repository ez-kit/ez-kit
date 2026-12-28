import { createContext, useContext, useRef, useState, type PropsWithChildren } from 'react'
import { UNSAFE_LocationContext, UNSAFE_RouteContext } from 'react-router'

import { DataRouterDataContext, DataRouterStateContext } from './react-router-navigation'
import { useNavigationEffect } from './use-router-query-port'

export const NavigationPending = createContext(false)
export const ParentBoundary = createContext<{ current: number } | null>(null)

export function UrlBoundary({ enabled, children }: PropsWithChildren<{ enabled: boolean }>) {
	const pending = useContext(NavigationPending)
	const parentRef = useContext(ParentBoundary)
	const nested = useRef(0)
	// Count disabled owners too. Their selection must reach the router bridge
	// before it reconciles the surviving connections in the parent layout effect.
	useNavigationEffect(() => {
		if (!parentRef) return
		parentRef.current++
		return () => {
			parentRef.current--
		}
	}, [parentRef])

	const location = useContext(UNSAFE_LocationContext)
	const route = useContext(UNSAFE_RouteContext)
	const data = useContext(DataRouterStateContext)
	const loaders = useContext(DataRouterDataContext)
	const next = { location, route, data, loaders, children }
	const committed = useRef(next)
	const [active, setActive] = useState(enabled)
	// Only the innermost owner holds its readers. Ancestors must pass through
	// new tab props, or the outgoing tab would consume the destination's page.
	const hold = enabled && nested.current === 0 && (pending || !active)
	const current = hold ? committed.current : next
	useNavigationEffect(() => {
		if (!hold) committed.current = next
		// Local selection can change without navigation.
		if (active !== enabled) setActive(enabled)
	})
	return (
		<ParentBoundary.Provider value={nested}>
			<UNSAFE_LocationContext.Provider value={current.location}>
				<UNSAFE_RouteContext.Provider value={current.route}>
					<DataRouterStateContext.Provider value={current.data}>
						<DataRouterDataContext.Provider value={current.loaders}>{current.children}</DataRouterDataContext.Provider>
					</DataRouterStateContext.Provider>
				</UNSAFE_RouteContext.Provider>
			</UNSAFE_LocationContext.Provider>
		</ParentBoundary.Provider>
	)
}
