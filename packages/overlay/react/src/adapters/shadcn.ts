import { useOverlayOpenChange, useOverlayPresence, useOverlayRef } from '../adapter'

import type { Dialog } from 'radix-ui'
import type { ComponentProps } from 'react'

type RootOptions = Pick<ComponentProps<typeof Dialog.Root>, 'onOpenChange'>
type OverlayOptions = Pick<ComponentProps<typeof Dialog.Overlay>, 'ref'>
type ContentOptions = Pick<
	ComponentProps<typeof Dialog.Content>,
	'ref' | 'onCloseAutoFocus' | 'onEscapeKeyDown' | 'onPointerDownOutside'
>

export function useOverlayDialogProps(options?: {
	root?: RootOptions
	overlay?: OverlayOptions
	content?: ContentOptions
}) {
	const lifecycle = useOverlayPresence(1000)
	const onOpenChange = useOverlayOpenChange(lifecycle.onOpenChange, options?.root?.onOpenChange)
	const overlayRef = useOverlayRef(lifecycle.backdropRef, options?.overlay?.ref)
	const contentRef = useOverlayRef(lifecycle.contentRef, options?.content?.ref)
	const contentProps = {
		ref: contentRef,
		onCloseAutoFocus(event) {
			options?.content?.onCloseAutoFocus?.(event)
			event.preventDefault()
		},
		onEscapeKeyDown(event) {
			options?.content?.onEscapeKeyDown?.(event)
			if (event.defaultPrevented) return
			if (lifecycle.isFrontmost()) lifecycle.markReason('escape')
			else event.preventDefault()
		},
		onPointerDownOutside(event) {
			options?.content?.onPointerDownOutside?.(event)
			if (event.defaultPrevented) return
			if (lifecycle.isFrontmost()) lifecycle.markReason('outside')
			else event.preventDefault()
		},
	} satisfies ContentOptions
	return {
		rootProps: { open: lifecycle.isOpen, onOpenChange },
		overlayProps: { ref: overlayRef },
		contentProps,
	}
}
