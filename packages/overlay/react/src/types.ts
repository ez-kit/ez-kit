import type { OverlayInstance } from './controller'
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
	overlay?: OverlayInstance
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

export type OverlayViewProps<Props extends object = Record<string, never>, Result = void> = {
	props: Readonly<Props>
	close: OverlayControls<Result>['close']
	resolve: OverlayControls<Result>['resolve']
}

export type OverlayApi = {
	open<Props extends object = Record<string, never>, Result = void>(
		View: ComponentType<OverlayViewProps<Props, Result>>,
		...args: Record<string, never> extends Props
			? [props?: NoInfer<Props>, options?: OpenOptions]
			: [props: NoInfer<Props>, options?: OpenOptions]
	): OverlayHandle<Props, Result>
	closeAll(reason?: CloseReason): void
}
