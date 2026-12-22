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

export type OverlayControls<Props extends object = object, Result = void> = OverlayAdapterControls & {
	update: (patch: Patch<Props>) => void
	resolve: (value: Result) => void
}

type ApplicationProps<Data> = Data & { overlay?: never }

export type Patch<Data> =
	Partial<ApplicationProps<Data>> | ((previous: Readonly<Data>) => Partial<ApplicationProps<Data>>)

export type OverlaySession<Result> = {
	readonly id: string
	close: (reason?: CloseReason) => void
	readonly result: Promise<OverlayResult<Result>>
	readonly closed: Promise<void>
}

export type OverlayHandle<Data, Result> = OverlaySession<Result> & {
	update(patch: Patch<Data>): void
}

export type OverlayProps<Props extends object = object, Result = void> = Readonly<Props> & {
	overlay: OverlayControls<Props, Result>
}

export type OverlayApi = {
	open<Props extends object = object, Result = void>(
		Component: ComponentType<OverlayProps<Props, Result>>,
		...args: Record<string, never> extends Props
			? [props?: ApplicationProps<NoInfer<Props>>, options?: OpenOptions]
			: [props: ApplicationProps<NoInfer<Props>>, options?: OpenOptions]
	): OverlayHandle<Props, Result>
	closeAll(reason?: CloseReason): void
}
