import { Component, createContext, memo, useContext, useInsertionEffect, useLayoutEffect } from 'react'

import { attachOverlay } from './controller'
import { overlayStore } from './store'

import type { OverlayStore } from './store'
import type { OverlayApi, OverlayControls, OverlayProviderProps } from './types'
import type { ReactNode } from 'react'

type CurrentOverlay = {
	id: string
	store: OverlayStore
	controls: OverlayControls<object, unknown>
}

const CurrentOverlayContext = /* @__PURE__ */ createContext<CurrentOverlay | null>(null)

export function OverlayProvider({ children, overlay, returnFocus }: OverlayProviderProps) {
	return (
		<overlayStore.Provider>
			<LifecycleOwner
				overlay={overlay}
				returnFocus={returnFocus}
			>
				{children}
				<OverlayHost />
			</LifecycleOwner>
		</overlayStore.Provider>
	)
}

function LifecycleOwner({
	children,
	overlay,
	returnFocus,
}: {
	children: ReactNode
	overlay: OverlayProviderProps['overlay']
	returnFocus: OverlayProviderProps['returnFocus']
}) {
	const store = overlayStore.useStore()

	useInsertionEffect(() => store.mount(), [store])
	useInsertionEffect(() => overlay?.[attachOverlay](store.getState().api), [overlay, store])
	useInsertionEffect(() => {
		store.setProviderFocus(returnFocus)
	}, [store, returnFocus])

	return children
}

export function useOverlay(): OverlayApi {
	return overlayStore.useStore().getState().api
}

export function useOverlayContext(): CurrentOverlay {
	const current = useContext(CurrentOverlayContext)
	if (!current) throw new Error('[@ez-kit/overlay-react] Overlay controls require a rendered overlay instance.')
	return current
}

export function useCurrentOverlay<Props extends object = object, Result = void>(): OverlayControls<Props, Result> {
	return useOverlayContext().controls as OverlayControls<Props, Result>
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
	const { close, onExited, isOpen, props, Component, resolve, update } = record
	const controls = { close, onExited, isOpen, resolve, update }
	return (
		<OverlayErrorBoundary
			store={store}
			id={id}
		>
			<CurrentOverlayContext.Provider value={{ id, store, controls }}>
				<Component
					{...props}
					overlay={controls}
				/>
			</CurrentOverlayContext.Provider>
		</OverlayErrorBoundary>
	)
})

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
