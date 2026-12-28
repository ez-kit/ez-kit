import { useContext, useReducer, useRef, type PropsWithChildren } from 'react'
import { UNSAFE_LocationContext, UNSAFE_RouteContext, useInRouterContext } from 'react-router'

import { useNavigationEffect } from './use-router-query-port'

// Keep the committed subtree and its router inputs together until the owner's
// layout effect has restored the real store. A synchronous follow-up render
// publishes the destination before paint, without remounting any readers.
export function UrlBoundary({ enabled, children }: PropsWithChildren<{ enabled: boolean }>) {
	const location = useContext(UNSAFE_LocationContext)
	const route = useContext(UNSAFE_RouteContext)
	const next = { enabled, location, route, children }
	const committed = useRef(next)
	const [, publish] = useReducer((n: number) => n + 1, 0)
	const previous = committed.current
	const pending =
		useInRouterContext() && enabled && (!previous.enabled || previous.location.location.key !== location.location.key)
	useNavigationEffect(() => {
		committed.current = next
		if (pending) publish()
	})
	const current = pending ? previous : next
	return (
		<UNSAFE_LocationContext.Provider value={current.location}>
			<UNSAFE_RouteContext.Provider value={current.route}>{current.children}</UNSAFE_RouteContext.Provider>
		</UNSAFE_LocationContext.Provider>
	)
}
