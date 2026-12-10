import type { ComponentType, ReactNode } from 'react'

export type CloseReason = 'cancel' | 'escape' | 'outside' | 'programmatic'

export type OverlayResult<Result> =
	| { status: 'resolved'; value: Result }
	| { status: 'dismissed'; reason: CloseReason | 'provider-unmounted' | 'render-error' }

export type ReturnFocus = () => HTMLElement | null

export type OpenOptions = {
	returnFocus?: ReturnFocus
	exitTimeoutMs?: number
}

export type OverlayProviderProps = {
	children?: ReactNode
	returnFocus?: ReturnFocus
}

export type OverlayAdapterControls = {
	isOpen: boolean
	close: (reason?: CloseReason) => void
	onExited: () => void
}

export type OverlayControls<Result> = OverlayAdapterControls & {
	resolve: (value: Result) => void
}

export type Patch<Data> = Partial<Data> | ((previous: Readonly<Data>) => Partial<Data>)

export type OverlaySession<Result> = {
	readonly id: string
	close: (reason?: CloseReason) => void
	readonly result: Promise<OverlayResult<Result>>
	readonly closed: Promise<void>
}

export type OverlayHandle<Data, Result> = OverlaySession<Result> & {
	update(patch: Patch<Data>): void
}

export type InlineRenderOptions<Result> = OpenOptions & {
	render: (controls: OverlayControls<Result>) => ReactNode
}

export type InlineOptions<Data extends object, Result> = OpenOptions & {
	data: Data
	render: (controls: OverlayControls<Result> & { data: Readonly<Data> }) => ReactNode
}

export type OverlayApi = {
	open<Props extends object, Result>(
		definition: OverlayDefinition<Props, Result>,
		props: NoInfer<Props>,
		options?: OpenOptions,
	): OverlayHandle<Props, Result>
	open<Props extends object>(
		component: ComponentType<Props>,
		props: NoInfer<Props>,
		options?: OpenOptions,
	): OverlayHandle<Props, unknown>
	open<Data extends object, Result = void>(options: InlineOptions<Data, Result>): OverlayHandle<Data, Result>
	open<Result = void>(
		input: ((controls: OverlayControls<Result>) => ReactNode) | InlineRenderOptions<Result>,
	): OverlaySession<Result>
	closeAll(reason?: CloseReason): void
}

export const definitionBrand = Symbol('OverlayDefinition')

export type OverlayDefinition<in out Props extends object, in out Result> = {
	readonly [definitionBrand]: (props: Readonly<Props>, controls: OverlayControls<Result>) => ReactNode
}

export function defineOverlay<Props extends object, Result = void>(
	render: (props: Readonly<Props>, controls: OverlayControls<Result>) => ReactNode,
): OverlayDefinition<Props, Result> {
	return Object.freeze({ [definitionBrand]: render })
}
