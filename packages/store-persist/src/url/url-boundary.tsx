import {
	Children,
	cloneElement,
	createContext,
	Fragment,
	isValidElement,
	useContext,
	useRef,
	useState,
	type PropsWithChildren,
	type ReactNode,
} from 'react'
import { UNSAFE_LocationContext, UNSAFE_RouteContext } from 'react-router'

import { DataRouterDataContext, DataRouterStateContext } from './react-router-navigation'
import { useNavigationEffect } from './use-router-query-port'

export const NavigationPending = createContext(false)
export const ParentBoundary = createContext<{ current: number } | null>(null)

export function UrlBoundary({ enabled, children }: PropsWithChildren<{ enabled: boolean }>) {
	const parentRef = useContext(ParentBoundary)
	// Count disabled owners too. Their selection must reach the router bridge
	// before it reconciles the surviving connections in the parent layout effect.
	useNavigationEffect(() => {
		if (!parentRef) return
		parentRef.current++
		return () => {
			parentRef.current--
		}
	}, [parentRef])

	// A tab selector needs the destination immediately. Its siblings may read
	// this store themselves, so determine ownership separately for each branch.
	function branch(child: ReactNode): ReactNode {
		if (isValidElement<PropsWithChildren>(child) && child.type === Fragment)
			return cloneElement(child, undefined, Children.map(child.props.children, branch))
		return <ReaderBranch enabled={enabled}>{child}</ReaderBranch>
	}
	return Children.map(children, branch)
}

function ReaderBranch({ enabled, children }: PropsWithChildren<{ enabled: boolean }>) {
	const pending = useContext(NavigationPending)
	const nested = useRef(0)
	const location = useContext(UNSAFE_LocationContext)
	const route = useContext(UNSAFE_RouteContext)
	const data = useContext(DataRouterStateContext)
	const loaders = useContext(DataRouterDataContext)
	const next = { location, route, data, loaders, children }
	const committed = useRef<typeof next | null>(null)
	const [active, setActive] = useState(enabled)
	const hold = enabled && nested.current === 0 && (pending || !active)
	const current = hold ? committed.current : next
	useNavigationEffect(() => {
		if (!hold) committed.current = next
		// Local selection can change without navigation.
		if (active !== enabled) setActive(enabled)
	})
	// A newly keyed reader has no previous route to show during this commit.
	if (!current) return null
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
