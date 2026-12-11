import { AlertDialog as HeroAlertDialog, Drawer as HeroDrawer, Modal as HeroModal } from '@heroui/react'

import { useOverlayOpenChange, useOverlayPresence, useOverlayRef } from '../adapter'

import type { ComponentProps, ReactNode, Ref } from 'react'

type BackdropOptions = Pick<
	ComponentProps<typeof HeroModal.Backdrop>,
	'ref' | 'onOpenChange' | 'shouldCloseOnInteractOutside'
>
type DrawerBackdropOptions = BackdropOptions & Pick<ComponentProps<typeof HeroDrawer.Backdrop>, 'onExit'>
// HeroUI 3.2 forwards refs in React 19, but its Container and Content declarations omit them.
type SurfaceOptions = { ref?: Ref<HTMLDivElement> }

function useHeroUIBackdrop(lifecycle: ReturnType<typeof useOverlayPresence>, options?: BackdropOptions) {
	return {
		ref: useOverlayRef(lifecycle.backdropRef, options?.ref),
		isOpen: lifecycle.isOpen,
		onOpenChange: useOverlayOpenChange(lifecycle.onOpenChange, options?.onOpenChange),
		shouldCloseOnInteractOutside(element: Element) {
			if (!lifecycle.isFrontmost() || options?.shouldCloseOnInteractOutside?.(element) === false) return false
			lifecycle.markReason('outside')
			return true
		},
	}
}

export function useOverlayModalProps(options?: { backdrop?: BackdropOptions; container?: SurfaceOptions }) {
	const lifecycle = useOverlayPresence(2000)
	const backdropProps = useHeroUIBackdrop(lifecycle, options?.backdrop)
	const ref = useOverlayRef(lifecycle.contentRef, options?.container?.ref)
	return { backdropProps, containerProps: { ref } }
}

function holdDrawerPanel(backdrop: HTMLElement) {
	// Drawer animates the dialog's translate while React Aria observes its positioning wrapper.
	const panel = backdrop.querySelector('[data-ez-overlay-drawer-dialog]')
	const animations = panel
		?.getAnimations()
		.filter((animation) => animation.pending || animation.playState === 'running')
	if (animations?.length)
		return Promise.allSettled(animations.map((animation) => animation.finished)).then(() => undefined)
}

export function useOverlayDrawerProps(options?: { backdrop?: DrawerBackdropOptions; content?: SurfaceOptions }) {
	const lifecycle = useOverlayPresence(2000)
	const backdrop = useHeroUIBackdrop(lifecycle, options?.backdrop)
	const ref = useOverlayRef(lifecycle.contentRef, options?.content?.ref)
	const onExit: NonNullable<DrawerBackdropOptions['onExit']> = (node) => {
		const panel = holdDrawerPanel(node)
		const user = options?.backdrop?.onExit?.(node)
		if (panel || user) return Promise.all([panel, user]).then(() => undefined)
	}
	return {
		backdropProps: { ...backdrop, onExit },
		contentProps: { ref },
		dialogProps: { 'data-ez-overlay-drawer-dialog': '' },
	}
}

type DataAttributes = { [name: `data-${string}`]: string | number | boolean }
type ManagedBackdrop<T> = Omit<T, 'children' | 'defaultOpen' | 'isOpen' | 'isExiting'> & DataAttributes
type ManagedPart<T> = Omit<T, 'children'> & DataAttributes
type ModalProps = {
	children?: ReactNode
	backdrop?: ManagedBackdrop<ComponentProps<typeof HeroModal.Backdrop>>
	container?: ManagedPart<ComponentProps<typeof HeroModal.Container>> & SurfaceOptions
	dialog?: ManagedPart<ComponentProps<typeof HeroModal.Dialog>>
}

function ManagedModal({ children, ...options }: ModalProps) {
	const { backdropProps, containerProps } = useOverlayModalProps(options)
	return (
		<HeroModal.Backdrop
			{...options.backdrop}
			{...backdropProps}
		>
			<HeroModal.Container
				{...options.container}
				{...containerProps}
			>
				<HeroModal.Dialog {...options.dialog}>{children}</HeroModal.Dialog>
			</HeroModal.Container>
		</HeroModal.Backdrop>
	)
}

export const Modal = /* @__PURE__ */ Object.assign(ManagedModal, {
	Header: HeroModal.Header,
	Heading: HeroModal.Heading,
	Body: HeroModal.Body,
	Footer: HeroModal.Footer,
	CloseTrigger: HeroModal.CloseTrigger,
	Icon: HeroModal.Icon,
})

type AlertDialogProps = {
	children?: ReactNode
	backdrop?: ManagedBackdrop<ComponentProps<typeof HeroAlertDialog.Backdrop>>
	container?: ManagedPart<ComponentProps<typeof HeroAlertDialog.Container>> & SurfaceOptions
	dialog?: ManagedPart<ComponentProps<typeof HeroAlertDialog.Dialog>>
}

function ManagedAlertDialog({ children, ...options }: AlertDialogProps) {
	const { backdropProps, containerProps } = useOverlayModalProps(options)
	return (
		<HeroAlertDialog.Backdrop
			{...options.backdrop}
			{...backdropProps}
		>
			<HeroAlertDialog.Container
				{...options.container}
				{...containerProps}
			>
				<HeroAlertDialog.Dialog {...options.dialog}>{children}</HeroAlertDialog.Dialog>
			</HeroAlertDialog.Container>
		</HeroAlertDialog.Backdrop>
	)
}

export const AlertDialog = /* @__PURE__ */ Object.assign(ManagedAlertDialog, {
	Header: HeroAlertDialog.Header,
	Heading: HeroAlertDialog.Heading,
	Body: HeroAlertDialog.Body,
	Footer: HeroAlertDialog.Footer,
	CloseTrigger: HeroAlertDialog.CloseTrigger,
	Icon: HeroAlertDialog.Icon,
})

type DrawerProps = {
	children?: ReactNode
	backdrop?: ManagedBackdrop<ComponentProps<typeof HeroDrawer.Backdrop>>
	content?: ManagedPart<ComponentProps<typeof HeroDrawer.Content>> & SurfaceOptions
	dialog?: ManagedPart<ComponentProps<typeof HeroDrawer.Dialog>>
}

function ManagedDrawer({ children, ...options }: DrawerProps) {
	const { backdropProps, contentProps, dialogProps } = useOverlayDrawerProps(options)
	return (
		<HeroDrawer.Backdrop
			{...options.backdrop}
			{...backdropProps}
		>
			<HeroDrawer.Content
				{...options.content}
				{...contentProps}
			>
				<HeroDrawer.Dialog
					{...options.dialog}
					{...dialogProps}
				>
					{children}
				</HeroDrawer.Dialog>
			</HeroDrawer.Content>
		</HeroDrawer.Backdrop>
	)
}

export const Drawer = /* @__PURE__ */ Object.assign(ManagedDrawer, {
	Header: HeroDrawer.Header,
	Heading: HeroDrawer.Heading,
	Body: HeroDrawer.Body,
	Footer: HeroDrawer.Footer,
	CloseTrigger: HeroDrawer.CloseTrigger,
	Handle: HeroDrawer.Handle,
})
