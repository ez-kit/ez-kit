import { createVirtualRowHeights } from '@ez-kit/data-grid-core'
import { createVirtualRowAnchor } from '@ez-kit/data-grid-core/virtualization'
import { useMemo } from 'react'

import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

import type { Virtualizer } from '@tanstack/react-virtual'

type RowVirtualizer = Virtualizer<HTMLDivElement, Element>
type Part = 'row' | 'panel'
type Target = { id: string; part: Part }

const ROW_MIN_HEIGHT = '--dg-virtual-row-min-height'

function createMeasurements(virtualizer: RowVirtualizer) {
	const heights = createVirtualRowHeights()
	const anchor = createVirtualRowAnchor()
	const listeners = new Set<() => void>()
	const nodes = new Map<HTMLTableRowElement, Target>()
	const roots = new Map<string, HTMLTableRowElement>()
	const dirty = new Set<string>()
	let indexes: ReadonlyMap<string, number> = new Map()
	let observer: ResizeObserver | undefined
	let frame = 0
	const scrollOffset = () => virtualizer.scrollElement?.scrollTop ?? 0

	const setFloor = (id: string, value: number | undefined) => {
		const node = roots.get(id)
		if (node) {
			if (value === undefined) node.style.removeProperty(ROW_MIN_HEIGHT)
			else node.style.setProperty(ROW_MIN_HEIGHT, `${String(value)}px`)
		}
	}
	const publish = (id: string) => {
		const index = indexes.get(id)
		if (index === undefined || !heights.has(id)) return
		const base = heights.floor(id) ?? virtualizer.options.estimateSize(index)
		virtualizer.resizeItem(index, base + heights.panel(id))
	}
	const measure = (node: HTMLTableRowElement, { id, part }: Target) => {
		if (!node.isConnected) return
		const { width, height } = node.getBoundingClientRect()
		if (!width || !height || !heights.record(id, part, height)) return
		if (part === 'row') setFloor(id, height)
		dirty.add(id)
	}
	const publishDirty = () => {
		if (!dirty.size) return
		for (const id of dirty) publish(id)
		for (const listener of listeners) listener()
		dirty.clear()
	}
	const measureMounted = () => {
		for (const [node, target] of nodes) measure(node, target)
		publishDirty()
	}
	const flush = () => {
		frame = 0
		if (anchor.active(scrollOffset())) restoreAnchor()
		else measureMounted()
	}
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(flush)
	}
	function restoreAnchor(): void {
		if (anchor.restore(virtualizer, indexes, measureMounted)) schedule()
	}
	const reset = () => {
		if (!heights.clear()) return
		const offset = scrollOffset()
		// In-flow sections are accounted for in scrollMargin. Sticky bands occupy the
		// same space before the center rows and over the viewport, so those offsets cancel.
		anchor.capture(virtualizer, offset)
		dirty.clear()
		for (const id of roots.keys()) setFloor(id, undefined)
		virtualizer.measure()
		schedule()
		if (anchor.active(offset)) restoreAnchor()
	}

	return {
		subscribe: (listener: () => void) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
		connect(scrollport: HTMLElement | null) {
			let width = scrollport?.clientWidth
			if (typeof ResizeObserver !== 'undefined') {
				observer = new ResizeObserver((entries) => {
					for (const { target } of entries) {
						if (target === scrollport) {
							const next = scrollport.clientWidth
							if (next && next !== width) {
								width = next
								reset()
							}
						} else {
							const row = target as HTMLTableRowElement
							const address = nodes.get(row)
							if (address) measure(row, address)
						}
					}
					publishDirty()
				})
				if (scrollport) observer.observe(scrollport)
				for (const node of nodes.keys()) observer.observe(node, { box: 'border-box' })
			}

			const adjust = virtualizer.shouldAdjustScrollPositionOnItemSizeChange
			virtualizer.shouldAdjustScrollPositionOnItemSizeChange = (item, _delta, instance) =>
				!anchor.active(scrollOffset()) && item.index < (instance.range?.startIndex ?? 0)
			const root = scrollport?.closest('[data-slot="grid-root"]')
			const density = root && typeof MutationObserver !== 'undefined' ? new MutationObserver(reset) : undefined
			if (root) density?.observe(root, { attributes: true, attributeFilter: ['class', 'style', 'data-density'] })
			const fonts = (scrollport?.ownerDocument as Partial<Document> | undefined)?.fonts
			fonts?.addEventListener('loadingdone', reset)
			schedule()
			return () => {
				observer?.disconnect()
				observer = undefined
				density?.disconnect()
				fonts?.removeEventListener('loadingdone', reset)
				cancelAnimationFrame(frame)
				frame = 0
				anchor.clear()
				virtualizer.shouldAdjustScrollPositionOnItemSizeChange = adjust
			}
		},

		setLayout(next: ReadonlyMap<string, number>, editing: string | null, expanded: (id: string) => boolean) {
			const changedIndexes = indexes !== next
			indexes = next
			if (changedIndexes) {
				for (const id of roots.keys()) dirty.add(id)
			}
			heights.setLayout(editing, expanded, (id) => {
				setFloor(id, heights.floor(id))
				dirty.add(id)
			})
			schedule()
		},
		ref(id: string, part: Part) {
			let previous: HTMLTableRowElement | null = null
			return (node: HTMLTableRowElement | null) => {
				if (previous) {
					observer?.unobserve(previous)
					nodes.delete(previous)
					if (part === 'row') {
						previous.style.removeProperty(ROW_MIN_HEIGHT)
						roots.delete(id)
					}
				}
				previous = node
				if (!node) return
				nodes.set(node, { id, part })
				if (part === 'row') {
					roots.set(id, node)
					setFloor(id, heights.floor(id))
				}
				observer?.observe(node, { box: 'border-box' })
				schedule()
			}
		},
		reset,
		remember() {
			anchor.remember(virtualizer)
		},
		dispose() {
			if (heights.clear()) virtualizer.measure()
		},
	}
}

export type DynamicRowMeasurements = ReturnType<typeof createMeasurements>

export function useDynamicRowMeasurements({
	virtualizer,
	indexes,
	editing,
	expanded,
	data,
	columns,
	layout,
}: {
	virtualizer: RowVirtualizer | null
	indexes: ReadonlyMap<string, number> | null
	editing: string | null
	expanded: true | Record<string, boolean> | undefined
	data: unknown
	columns: unknown
	layout: unknown
}) {
	const measurements = useMemo(() => (virtualizer ? createMeasurements(virtualizer) : null), [virtualizer])
	// The mutable Virtualizer exposes its current declared scrollport after its layout effect.
	const scrollport = virtualizer?.scrollElement

	useSafeLayoutEffect(
		() => measurements?.connect(virtualizer?.scrollElement ?? null),
		[measurements, scrollport, virtualizer],
	)
	useSafeLayoutEffect(
		() => () => {
			measurements?.dispose()
		},
		[measurements],
	)
	useSafeLayoutEffect(() => {
		if (indexes) measurements?.setLayout(indexes, editing, (id) => expanded === true || expanded?.[id] === true)
	}, [measurements, indexes, editing, expanded])
	useSafeLayoutEffect(() => {
		measurements?.reset()
	}, [measurements, data, columns, layout])
	// Keep the committed window until a data reset has captured its anchor.
	useSafeLayoutEffect(() => measurements?.remember())
	return measurements
}
