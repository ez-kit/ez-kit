'use client'

import { useOverlayPresence, useOverlayRef } from '@ez-kit/overlay-react/adapters/hooks'

import type { Ref } from 'react'

type ChangeDetails = { reason: string; isCanceled: boolean; cancel(): void }

export function useBaseOverlayProps<Details extends ChangeDetails>(
	onOpenChange: ((open: boolean, details: Details) => void) | undefined,
	overlayRef: Ref<HTMLDivElement> | undefined,
	contentRef: Ref<HTMLDivElement> | undefined,
) {
	const lifecycle = useOverlayPresence(1000)
	return {
		rootProps: {
			open: lifecycle.isOpen,
			onOpenChange(open: boolean, details: Details) {
				if (!open && !lifecycle.isFrontmost()) {
					details.cancel()
					return
				}
				onOpenChange?.(open, details)
				if (details.isCanceled || open) return
				if (details.reason === 'escape-key') lifecycle.markReason('escape')
				if (details.reason === 'outside-press') lifecycle.markReason('outside')
				lifecycle.onOpenChange(open)
			},
		},
		overlayProps: { ref: useOverlayRef(lifecycle.backdropRef, overlayRef) },
		contentProps: { ref: useOverlayRef(lifecycle.contentRef, contentRef) },
	}
}
