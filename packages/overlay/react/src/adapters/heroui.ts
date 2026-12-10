import { useOverlayOpenChange, useOverlayPresence, useOverlayRef } from '../adapter'

import type { Drawer, Modal } from '@heroui/react'
import type { ComponentProps, Ref } from 'react'

type BackdropOptions = Pick<
	ComponentProps<typeof Modal.Backdrop>,
	'ref' | 'onOpenChange' | 'shouldCloseOnInteractOutside'
>
type DrawerBackdropOptions = BackdropOptions & Pick<ComponentProps<typeof Drawer.Backdrop>, 'onExit'>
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
