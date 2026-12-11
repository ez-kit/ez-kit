import { AlertDialog as HeroAlertDialog, Drawer as HeroDrawer, Modal as HeroModal } from '@heroui/react'
import { createContext, use } from 'react'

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

	return {
		backdropProps: { ...backdrop, onExit: composeDrawerExit(options?.backdrop?.onExit) },
		contentProps: { ref },
		dialogProps: { 'data-ez-overlay-drawer-dialog': '' },
	}
}

type DataAttributes = { [name: `data-${string}`]: string | number | boolean }
type ManagedBackdrop<T> = Omit<T, 'defaultOpen' | 'isOpen' | 'isExiting'> & DataAttributes
type ManagedSurface<T> = T & SurfaceOptions & DataAttributes

const LifecycleContext = /* @__PURE__ */ createContext<ReturnType<typeof useOverlayPresence> | null>(null)

function ManagedRoot({ children }: { children?: ReactNode }) {
	const lifecycle = useOverlayPresence(2000)
	return <LifecycleContext value={lifecycle}>{children}</LifecycleContext>
}

function useManagedLifecycle() {
	const lifecycle = use(LifecycleContext)
	if (!lifecycle) throw new Error('HeroUI overlay parts must be rendered inside their managed overlay root.')
	return lifecycle
}

function composeDrawerExit(onExit?: DrawerBackdropOptions['onExit']): NonNullable<DrawerBackdropOptions['onExit']> {
	return (node) => {
		const panel = holdDrawerPanel(node)
		const user = onExit?.(node)
		if (panel || user) return Promise.all([panel, user]).then(() => undefined)
	}
}

function ModalBackdrop(props: ManagedBackdrop<ComponentProps<typeof HeroModal.Backdrop>>) {
	const lifecycleProps = useHeroUIBackdrop(useManagedLifecycle(), props)
	return (
		<HeroModal.Backdrop
			{...props}
			{...lifecycleProps}
		/>
	)
}

function ModalContainer(props: ManagedSurface<ComponentProps<typeof HeroModal.Container>>) {
	const ref = useOverlayRef(useManagedLifecycle().contentRef, props.ref)
	return (
		<HeroModal.Container
			{...props}
			{...{ ref }}
		/>
	)
}

export const Modal = /* @__PURE__ */ Object.assign(
	({ children }: { children?: ReactNode }) => <ManagedRoot>{children}</ManagedRoot>,
	{
		Backdrop: ModalBackdrop,
		Container: ModalContainer,
		Dialog: HeroModal.Dialog,
		Header: HeroModal.Header,
		Heading: HeroModal.Heading,
		Body: HeroModal.Body,
		Footer: HeroModal.Footer,
		CloseTrigger: HeroModal.CloseTrigger,
		Icon: HeroModal.Icon,
	},
)

function AlertDialogBackdrop(props: ManagedBackdrop<ComponentProps<typeof HeroAlertDialog.Backdrop>>) {
	const lifecycleProps = useHeroUIBackdrop(useManagedLifecycle(), props)
	return (
		<HeroAlertDialog.Backdrop
			{...props}
			{...lifecycleProps}
		/>
	)
}

function AlertDialogContainer(props: ManagedSurface<ComponentProps<typeof HeroAlertDialog.Container>>) {
	const ref = useOverlayRef(useManagedLifecycle().contentRef, props.ref)
	return (
		<HeroAlertDialog.Container
			{...props}
			{...{ ref }}
		/>
	)
}

export const AlertDialog = /* @__PURE__ */ Object.assign(
	({ children }: { children?: ReactNode }) => <ManagedRoot>{children}</ManagedRoot>,
	{
		Backdrop: AlertDialogBackdrop,
		Container: AlertDialogContainer,
		Dialog: HeroAlertDialog.Dialog,
		Header: HeroAlertDialog.Header,
		Heading: HeroAlertDialog.Heading,
		Body: HeroAlertDialog.Body,
		Footer: HeroAlertDialog.Footer,
		CloseTrigger: HeroAlertDialog.CloseTrigger,
		Icon: HeroAlertDialog.Icon,
	},
)

function DrawerBackdrop({ onExit, ...props }: ManagedBackdrop<ComponentProps<typeof HeroDrawer.Backdrop>>) {
	const lifecycleProps = useHeroUIBackdrop(useManagedLifecycle(), props)
	return (
		<HeroDrawer.Backdrop
			{...props}
			{...lifecycleProps}
			onExit={composeDrawerExit(onExit)}
		/>
	)
}

function DrawerContent(props: ManagedSurface<ComponentProps<typeof HeroDrawer.Content>>) {
	const ref = useOverlayRef(useManagedLifecycle().contentRef, props.ref)
	return (
		<HeroDrawer.Content
			{...props}
			{...{ ref }}
		/>
	)
}

function DrawerDialog(props: ComponentProps<typeof HeroDrawer.Dialog>) {
	return (
		<HeroDrawer.Dialog
			{...props}
			data-ez-overlay-drawer-dialog=''
		/>
	)
}

export const Drawer = /* @__PURE__ */ Object.assign(
	({ children }: { children?: ReactNode }) => <ManagedRoot>{children}</ManagedRoot>,
	{
		Backdrop: DrawerBackdrop,
		Content: DrawerContent,
		Dialog: DrawerDialog,
		Header: HeroDrawer.Header,
		Heading: HeroDrawer.Heading,
		Body: HeroDrawer.Body,
		Footer: HeroDrawer.Footer,
		CloseTrigger: HeroDrawer.CloseTrigger,
		Handle: HeroDrawer.Handle,
	},
)
