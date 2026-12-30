'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { isLinkItemActive } from 'fumadocs-ui/layouts/shared'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { MainItemType } from 'fumadocs-ui/layouts/shared'

const spring = { type: 'spring', stiffness: 500, damping: 40 } as const

export function PackageSelection({ link }: { link: MainItemType }) {
	const pathname = usePathname()
	const reducedMotion = useReducedMotion()
	if (!isLinkItemActive(link, pathname)) return null

	return (
		<motion.span
			aria-hidden='true'
			data-navbar-selection=''
			layoutId='docs-package-selection'
			className='pointer-events-none absolute inset-0 rounded-md bg-foreground/10'
			transition={reducedMotion ? { duration: 0 } : spring}
		/>
	)
}

/** Each Fumadocs sidebar owns its own tree, including folders mounted on demand. */
export function SidebarSelection() {
	const marker = useRef<HTMLSpanElement>(null)
	const [active, setActive] = useState<HTMLAnchorElement | null>(null)
	const layoutId = useId()
	const reducedMotion = useReducedMotion()

	useLayoutEffect(() => {
		const sidebar = marker.current?.closest('#nd-sidebar, #nd-sidebar-mobile')
		if (!sidebar) return

		function syncSelection() {
			const link = sidebar?.querySelector<HTMLAnchorElement>('[data-radix-scroll-area-viewport] a[data-active="true"]')
			// Version pages are hidden tree entries under the visible Releases link.
			setActive(
				link?.pathname.includes('/releases/')
					? (sidebar?.querySelector<HTMLAnchorElement>('a[href$="/releases"]') ?? null)
					: (link ?? null),
			)
		}

		syncSelection()
		const observer = new MutationObserver(syncSelection)
		observer.observe(sidebar, { subtree: true, childList: true, attributeFilter: ['data-active', 'href'] })
		return () => {
			observer.disconnect()
		}
	}, [])

	return (
		<>
			<span
				hidden
				ref={marker}
			/>
			{active &&
				createPortal(
					<motion.span
						aria-hidden='true'
						data-sidebar-selection=''
						layoutId={layoutId}
						className='pointer-events-none absolute inset-0 rounded-lg bg-fd-primary/10'
						transition={reducedMotion ? { duration: 0 } : spring}
					/>,
					active,
				)}
		</>
	)
}

type Highlight = {
	host: HTMLElement
	location: 'navbar' | 'sidebar'
	x: number
	y: number
	width: number
	height: number
	visible: boolean
}

/** A decorative layer over Fumadocs' package links and sidebar tree; it never handles clicks or focus. */
export function NavigationHighlight() {
	const [highlight, setHighlight] = useState<Highlight | null>(null)
	const reducedMotion = useReducedMotion()

	useEffect(() => {
		let target: HTMLElement | null = null
		let fadeTimer: number | undefined

		function findItem(node: EventTarget | null): HTMLElement | null {
			if (!(node instanceof Element)) return null
			const item = node.closest('a, button')
			if (!(item instanceof HTMLElement)) return null
			if (item.matches('[data-header-body] > div:last-child > div:first-child > a')) return item
			if (!item.closest(':is(#nd-sidebar, #nd-sidebar-mobile) [data-radix-scroll-area-viewport]')) return null
			if (item.matches(':disabled, [aria-disabled="true"]')) return null
			return item
		}

		function moveTo(item: HTMLElement) {
			const viewport = item.closest('[data-radix-scroll-area-viewport]')
			const host = viewport ? viewport.parentElement : item.parentElement
			if (!(host instanceof HTMLElement) || !item.isConnected) return
			const box = item.getBoundingClientRect()
			const bounds = host.getBoundingClientRect()
			setHighlight({
				host,
				location: viewport ? 'sidebar' : 'navbar',
				x: box.left - bounds.left,
				y: box.top - bounds.top,
				width: box.width,
				height: box.height,
				visible: true,
			})
		}

		function onPointerOver(event: PointerEvent) {
			if (event.pointerType === 'touch' || !window.matchMedia('(hover: hover)').matches) return
			const item = findItem(event.target)
			if (!item) return
			window.clearTimeout(fadeTimer)
			target = item
			moveTo(item)
		}

		function onPointerOut(event: PointerEvent) {
			if (!target || !findItem(event.target)) return
			if (findItem(event.relatedTarget)) return
			window.clearTimeout(fadeTimer)
			fadeTimer = window.setTimeout(() => {
				target = null
				setHighlight((previous) => (previous ? { ...previous, visible: false } : previous))
			}, 100)
		}

		function onLayoutChange() {
			if (target?.isConnected) moveTo(target)
			else if (target) {
				target = null
				setHighlight((previous) => (previous ? { ...previous, visible: false } : previous))
			}
		}

		document.addEventListener('pointerover', onPointerOver)
		document.addEventListener('pointerout', onPointerOut)
		window.addEventListener('scroll', onLayoutChange, true)
		window.addEventListener('resize', onLayoutChange)
		return () => {
			window.clearTimeout(fadeTimer)
			document.removeEventListener('pointerover', onPointerOver)
			document.removeEventListener('pointerout', onPointerOut)
			window.removeEventListener('scroll', onLayoutChange, true)
			window.removeEventListener('resize', onLayoutChange)
		}
	}, [])

	if (!highlight) return null
	return createPortal(
		<motion.div
			aria-hidden='true'
			data-sidebar-highlight={highlight.location === 'sidebar' ? '' : undefined}
			data-navbar-highlight={highlight.location === 'navbar' ? '' : undefined}
			className='bg-fd-primary/6 pointer-events-none absolute top-0 left-0 z-0 rounded-lg'
			initial={{ x: highlight.x, y: highlight.y, width: highlight.width, height: highlight.height, opacity: 0 }}
			animate={{
				x: highlight.x,
				y: highlight.y,
				width: highlight.width,
				height: highlight.height,
				opacity: highlight.visible ? 1 : 0,
			}}
			transition={reducedMotion ? { duration: 0 } : { ...spring, opacity: { duration: 0.16 } }}
		/>,
		highlight.host,
	)
}
