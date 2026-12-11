'use client'

import { useLayoutEffect, useRef } from 'react'

import { useProjectPresence } from './project-presence'

import type { OverlaySlot } from './project-presence'
import type { Ref } from 'react'

type ChangeDetails = { reason: string; isCanceled: boolean; cancel(): void; preventUnmountOnClose(): void }

export function useBaseOverlayProps<Details extends ChangeDetails>(
	slot: OverlaySlot,
	onOpenChange: ((open: boolean, details: Details) => void) | undefined,
	ref: Ref<HTMLDivElement> | undefined,
) {
	const lifecycle = useProjectPresence(slot, ref)
	const { isOpen, getSurfaces } = lifecycle
	const actionsRef = useRef<{ close(): void; unmount(): void } | null>(null)

	useLayoutEffect(() => {
		const actions = actionsRef.current
		const { content, backdrop } = getSurfaces()
		const win = content?.ownerDocument.defaultView
		if (isOpen || !actions || !win) return

		// Base UI normally waits for the popup alone. Signal a native close even
		// when the session was settled by application code, then release both parts.
		actions.close()
		let active = true
		const frame = win.requestAnimationFrame(() => {
			const animations = [...content.getAnimations(), ...(backdrop?.getAnimations() ?? [])].filter((animation) =>
				Number.isFinite(animation.effect?.getComputedTiming().endTime),
			)
			void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
				if (active) actions.unmount()
			})
		})
		return () => {
			active = false
			win.cancelAnimationFrame(frame)
		}
	}, [getSurfaces, isOpen])

	return {
		rootProps: {
			open: isOpen,
			actionsRef,
			onOpenChange(open: boolean, details: Details) {
				if (!open && !isOpen) {
					details.preventUnmountOnClose()
					return
				}
				if (!open && !lifecycle.isFrontmost()) {
					details.cancel()
					return
				}
				onOpenChange?.(open, details)
				if (details.isCanceled || open) return
				details.preventUnmountOnClose()
				if (details.reason === 'escape-key') lifecycle.markReason('escape')
				if (details.reason === 'outside-press') lifecycle.markReason('outside')
				lifecycle.onOpenChange(open)
			},
		},
		contentProps: { ref: lifecycle.ref },
	}
}
