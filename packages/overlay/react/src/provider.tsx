import { Component, createContext, memo, useContext, useInsertionEffect, useLayoutEffect } from 'react'

import { overlayStore } from './store'

import type { OverlayStore } from './store'
import type { OverlayApi, OverlayControls, OverlayDefinition, OverlayProviderProps } from './types'
import type { ReactNode } from 'react'

type CurrentOverlay = {
	id: string
	store: OverlayStore
	controls: OverlayControls<unknown>
	definition: object | undefined
}

const CurrentOverlayContext = /* @__PURE__ */ createContext<CurrentOverlay | null>(null)

export function OverlayProvider({ children, returnFocus }: OverlayProviderProps) {
	return (
		<overlayStore.Provider>
			<LifecycleOwner returnFocus={returnFocus}>
				{children}
				<OverlayHost />
			</LifecycleOwner>
		</overlayStore.Provider>
	)
}

function LifecycleOwner({
	children,
	returnFocus,
}: {
	children: ReactNode
	returnFocus: OverlayProviderProps['returnFocus']
}) {
	const store = overlayStore.useStore()

	useInsertionEffect(() => store.mount(), [store])
	useInsertionEffect(() => {
		store.setProviderFocus(returnFocus)
	}, [store, returnFocus])

	return children
}

export function useOverlay(): OverlayApi {
	return overlayStore.useStore().getState().api
}

export function useCurrentOverlay(): CurrentOverlay {
	const current = useContext(CurrentOverlayContext)
	if (!current) throw new Error('[@ez-kit/overlay-react] Overlay controls require a rendered overlay instance.')
	return current
}

export function useOverlayControls(): OverlayControls<unknown>
export function useOverlayControls<Props extends object, Result>(
	definition: OverlayDefinition<Props, Result>,
): OverlayControls<Result>
export function useOverlayControls(definition?: object): OverlayControls<unknown> {
	const current = useCurrentOverlay()
	if (definition !== undefined && definition !== current.definition) {
		throw new Error('[@ez-kit/overlay-react] Overlay controls require an instance of the supplied definition.')
	}
	return current.controls
}

function OverlayHost() {
	const store = overlayStore.useStore()
	const ids = overlayStore.useSelector((state) => state.ids)

	useLayoutEffect(() => {
		store.commitRemovals(ids)
	}, [store, ids])

	return ids.map((id) => (
		<OverlayEntry
			key={id}
			id={id}
		/>
	))
}

const OverlayEntry = /* @__PURE__ */ memo(function OverlayEntry({ id }: { id: string }) {
	const store = overlayStore.useStore()
	const record = overlayStore.useSelector((state) => state.entries.get(id))

	useInsertionEffect(() => {
		store.markCommitted(id)
	}, [id, store])

	if (!record) return null
	const { close, onExited, isOpen, data, render, definition, resolve } = record
	return (
		<OverlayErrorBoundary
			store={store}
			id={id}
		>
			<CurrentOverlayContext.Provider value={{ id, store, definition, controls: { close, onExited, isOpen, resolve } }}>
				<RenderOverlay render={() => render(data, isOpen)} />
			</CurrentOverlayContext.Provider>
		</OverlayErrorBoundary>
	)
})

function RenderOverlay({ render }: { render: () => ReactNode }) {
	return render()
}

class OverlayErrorBoundary extends Component<
	{ children: ReactNode; store: OverlayStore; id: string },
	{ failed: boolean }
> {
	state = { failed: false }

	static getDerivedStateFromError() {
		return { failed: true }
	}

	componentDidCatch(error: unknown) {
		this.props.store.reportRenderError(this.props.id)
		throw error
	}

	render() {
		return this.state.failed ? null : this.props.children
	}
}
