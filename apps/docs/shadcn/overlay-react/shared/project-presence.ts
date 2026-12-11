'use client'

import { useOverlayPresence, useOverlayRef } from '@ez-kit/overlay-react/adapters/hooks'
import { useCallback, useLayoutEffect, useRef } from 'react'

import type { Ref } from 'react'

export type PartProps<T> = Omit<T, 'children' | 'forceMount' | 'keepMounted'> & {
	[name: `data-${string}`]: string | number | boolean
}

export type OverlaySlot = 'dialog' | 'alert-dialog' | 'sheet' | 'drawer'

function findBackdrop(content: HTMLElement, slot: OverlaySlot) {
	const selector = `[data-slot="${slot}-overlay"]`
	// React Aria wraps the content. Base UI may insert focus guards between
	// the backdrop and content inside its portal. Radix renders sibling parts.
	return (
		content.closest<HTMLElement>(selector) ??
		content.closest(`[data-slot="${slot}-portal"]`)?.querySelector<HTMLElement>(selector) ??
		content.previousElementSibling?.closest<HTMLElement>(selector)
	)
}

export function useProjectPresence<T extends HTMLElement>(slot: OverlaySlot, ref?: Ref<T>) {
	const lifecycle = useOverlayPresence(2000)
	const { backdropRef, contentRef } = lifecycle
	const tracked = useRef<{ content?: HTMLElement; backdrop?: HTMLElement; observer?: MutationObserver }>({})

	const track = useCallback(
		(node: T | null) => {
			const state = tracked.current
			state.observer?.disconnect()
			delete state.observer
			if (node) {
				const content = node.closest<HTMLElement>(`[data-slot="${slot}-content"], [data-slot="drawer-popup"]`) ?? node
				state.content = content
				const backdrop = findBackdrop(content, slot)
				if (backdrop) state.backdrop = backdrop
				else delete state.backdrop
				backdropRef(backdrop ?? null)
				contentRef(content)
				return
			}
			delete state.content
			contentRef(null)

			const backdrop = state.backdrop
			if (!backdrop?.isConnected) {
				delete state.backdrop
				backdropRef(null)
				return
			}

			// A portal can remove the content and its backdrop in different commits.
			const observer = new MutationObserver(() => {
				if (backdrop.isConnected) return
				observer.disconnect()
				delete state.observer
				delete state.backdrop
				backdropRef(null)
			})
			observer.observe(backdrop.ownerDocument, { childList: true, subtree: true })
			state.observer = observer
		},
		[backdropRef, contentRef, slot],
	)

	useLayoutEffect(() => () => tracked.current.observer?.disconnect(), [])
	const getSurfaces = useCallback(() => tracked.current, [])
	return { ...lifecycle, getSurfaces, ref: useOverlayRef(track, ref) }
}
