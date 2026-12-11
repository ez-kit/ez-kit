import { useCallback, useInsertionEffect, useLayoutEffect, useMemo, useRef } from 'react'

import { useCurrentOverlay, useOverlayControls } from './provider'

import type { FocusTargets } from './store'
import type { CloseReason } from './types'
import type { Ref } from 'react'

function composeOverlayRef<T>(track: (node: T | null) => void, ref?: Ref<T>) {
	return (node: T | null) => {
		track(node)
		if (typeof ref === 'function') {
			const cleanup = ref(node)
			if (typeof cleanup === 'function') {
				return () => {
					track(null)
					cleanup()
				}
			}
		} else if (ref) {
			ref.current = node
		}
	}
}

/** Attach a kit surface and preserve the application's object or callback ref. */
export function useOverlayRef<T>(track: (node: T | null) => void, ref?: Ref<T>) {
	return useMemo(() => composeOverlayRef(track, ref), [ref, track])
}

export function useOverlayOpenChange(update: (open: boolean) => void, onOpenChange?: (open: boolean) => void) {
	return useCallback(
		(open: boolean) => {
			update(open)
			onOpenChange?.(open)
		},
		[onOpenChange, update],
	)
}

const surfaces = new WeakMap<Document, Set<HTMLElement>>()

function getTopSurface(doc: Document): HTMLElement | undefined {
	return [...(surfaces.get(doc) ?? [])].reverse().find((element) => element.isConnected)
}

function registerSurface(element: HTMLElement) {
	const doc = element.ownerDocument
	let stack = surfaces.get(doc)
	if (!stack) {
		stack = new Set()
		surfaces.set(doc, stack)
	}
	stack.add(element)
}

function unregisterSurface(element: HTMLElement) {
	surfaces.get(element.ownerDocument)?.delete(element)
}

const focusable = [
	'a[href]',
	'area[href]',
	'button',
	'input:not([type="hidden"])',
	'select',
	'textarea',
	'summary',
	'iframe',
	'[tabindex]',
	'[contenteditable]:not([contenteditable="false"])',
].join(',')

function canFocus(element: HTMLElement, doc: Document) {
	return (
		element.isConnected &&
		element.ownerDocument === doc &&
		element.matches(focusable) &&
		!element.matches(':disabled') &&
		!element.closest('[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"]') &&
		element.getClientRects().length > 0 &&
		element.ownerDocument.defaultView?.getComputedStyle(element).visibility === 'visible'
	)
}

function focusScope(doc: Document) {
	return (
		doc.querySelector('dialog:modal') ??
		getTopSurface(doc) ??
		[...doc.querySelectorAll('[aria-modal="true"]')]
			.reverse()
			.find((node) => !node.closest('[aria-hidden="true"], [inert]') && node.getClientRects().length > 0)
	)
}

function restoreFocus(doc: Document, { preferred, opener, fallback }: FocusTargets) {
	const active = doc.activeElement
	const scope = focusScope(doc)
	// A kit can focus its dialog container while handing focus back to the remaining window.
	const focusedContainer =
		active === scope ||
		(scope?.contains(active) && active?.matches('[role="dialog"][tabindex="-1"], [role="alertdialog"][tabindex="-1"]'))
	if (active?.isConnected && active !== doc.body && active !== doc.documentElement && !focusedContainer) return

	for (const getTarget of [preferred, () => opener ?? null, fallback]) {
		const target = getTarget?.()
		if (!target || !canFocus(target, doc) || (scope && !scope.contains(target))) continue
		// A getter can open a different window or move focus itself.
		if (doc.activeElement !== active || focusScope(doc) !== scope) return
		target.focus({ preventScroll: true })
		if (doc.activeElement !== active) return
	}
}

/** Internal integration for the ez-kit kits. */
export function useOverlayPresence(timeout: number) {
	const { id, store } = useCurrentOverlay()
	const { isOpen, close, onExited } = useOverlayControls()
	const state = useRef({
		mounted: false,
		closing: false,
		scheduled: false,
		backdrop: null as HTMLElement | null,
		content: null as HTMLElement | null,
		document: null as Document | null,
		reason: undefined as { reason: CloseReason } | undefined,
	})

	const checkExit = useCallback(() => {
		const current = state.current
		if (!current.mounted || current.scheduled) return
		current.scheduled = true
		queueMicrotask(() => {
			current.scheduled = false
			if (current.mounted && current.closing && !current.backdrop && !current.content) {
				onExited()
			}
		})
	}, [onExited])

	const backdropRef = useCallback(
		(element: HTMLElement | null) => {
			state.current.backdrop = element
			if (element) state.current.document = element.ownerDocument
			checkExit()
		},
		[checkExit],
	)

	const contentRef = useCallback(
		(element: HTMLElement | null) => {
			const current = state.current
			const previous = current.content
			current.content = element
			if (previous && previous !== element) {
				queueMicrotask(() => {
					if (current.content !== previous) unregisterSurface(previous)
				})
			}
			if (element) {
				current.document = element.ownerDocument
				if (current.closing) element.inert = true
				registerSurface(element)
			}
			checkExit()
		},
		[checkExit],
	)

	useInsertionEffect(() => {
		const current = state.current
		current.mounted = true
		const unregister = store.registerAdapter(id, {
			timeout,
			restoreFocus(targets) {
				const doc = current.document
				// React Aria queues native restoration during layout cleanup, before this frame callback.
				// The Radix shell intercepts its default restoration.
				doc?.defaultView?.requestAnimationFrame(() => {
					restoreFocus(doc, targets)
				})
			},
		})
		return () => {
			current.mounted = false
			// Retain the committed exit policy through the deletion commit. This also covers
			// provider teardown, where the owner reads it after its children have unmounted.
			queueMicrotask(unregister)
		}
	}, [id, store, timeout])

	useLayoutEffect(() => {
		const current = state.current
		current.closing = !isOpen
		if (current.closing && current.content) current.content.inert = true
		checkExit()
	}, [checkExit, isOpen])

	const isFrontmost = useCallback(() => {
		const { content, document } = state.current
		return !!document && getTopSurface(document) === content
	}, [])

	const markReason = useCallback((reason: CloseReason) => {
		const marker = { reason }
		state.current.reason = marker
		queueMicrotask(() => {
			if (state.current.reason === marker) state.current.reason = undefined
		})
	}, [])

	const onOpenChange = useCallback(
		(open: boolean) => {
			if (!open && isFrontmost()) close(state.current.reason?.reason)
		},
		[close, isFrontmost],
	)

	return { isOpen, close, onOpenChange, isFrontmost, markReason, backdropRef, contentRef }
}
