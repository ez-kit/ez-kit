import { columnWindowing } from '@ez-kit/data-grid-core'
import { isScrollKey, resolveScrollTarget } from '@ez-kit/data-grid-core/virtualization'

import { logicalScrollLeft } from '../utils/column-window'
import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

import { COLUMN_DRAGGING_ATTR } from './dnd/dragging-attrs'
import { attachGridScroll } from './grid-scroll'

import type { DataTable, GridFeatures } from '../types'
import type { Virtualizer } from '@tanstack/react-virtual'

type Bounds = { start: number; end: number }
export const alignedScrollOffset = columnWindowing.alignedScrollOffset

type ScrollPortOptions<TRow extends object> = {
	element: HTMLDivElement | null
	table: DataTable<GridFeatures, TRow>
	rowVirtualizer: Virtualizer<HTMLDivElement, Element> | null
}

const TABLE = '[data-slot="table"]'
const ROW = '[data-slot="tr"][data-row-id]'
const LEAF_HEADER = `[data-slot="thead"] :is(tr, [data-slot="tr"]):last-child [data-slot="th"][data-column-id]:not([${COLUMN_DRAGGING_ATTR}])`

function owns(root: HTMLElement, element: HTMLElement): boolean {
	return element.closest(TABLE) === root
}

function findItem(
	root: HTMLElement,
	selector: string,
	field: 'rowId' | 'columnId',
	id: string,
): HTMLElement | undefined {
	return Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
		(element) => element.dataset[field] === id && owns(root, element),
	)
}

function elementHeight(element: HTMLElement | null): number {
	return element?.getBoundingClientRect().height ?? 0
}

function bandHeight(root: HTMLElement, side: 'top' | 'bottom'): number {
	let height = 0
	for (const row of root.querySelectorAll<HTMLElement>(`[data-slot="tr"][data-pinned="${side}"]`)) {
		if (owns(root, row)) height += elementHeight(row)
	}
	return height
}

function portRect(element: HTMLElement): { top: number; left: number; right: number } {
	const bounds = element.getBoundingClientRect()
	const left = bounds.left + element.clientLeft
	return { top: bounds.top + element.clientTop, left, right: left + element.clientWidth }
}

const MAX_CORRECTIONS = 12
const MAX_SMOOTH_FRAMES = 180
export function useGridScrollPort<TRow extends object>({
	element,
	table,
	rowVirtualizer,
}: ScrollPortOptions<TRow>): void {
	useSafeLayoutEffect(() => {
		if (!element) return
		const browser = element.ownerDocument.defaultView
		if (!browser) return

		let nextFrame = 0
		let isSmooth = false
		const cancelFrame = () => {
			browser.cancelAnimationFrame(nextFrame)
			nextFrame = 0
		}
		function cancel(): void {
			cancelFrame()
			if (!isSmooth) return
			isSmooth = false
			element?.scrollTo({ top: element.scrollTop, left: element.scrollLeft, behavior: 'instant' })
		}

		const detach = attachGridScroll(table.scroll, (request) => {
			cancel()
			const model = resolveScrollTarget(table, request)
			const root = element.querySelector<HTMLElement>(TABLE)
			if (!model || !root) return
			const { geometry, column, rowIndex, rtl } = model
			const sign = rtl ? -1 : 1
			const dynamicCell =
				request.row !== undefined && request.column !== undefined && table.grid.virtualization?.row?.dynamic === true
			let frames = 0
			let settledFrames = 0

			const apply = () => {
				nextFrame = 0
				if (!root.isConnected || !element.isConnected || !model.isCurrent()) {
					cancel()
					return
				}
				if (isSmooth) {
					if (++frames >= MAX_SMOOTH_FRAMES) isSmooth = false
					else nextFrame = browser.requestAnimationFrame(apply)
					return
				}
				const port = portRect(element)
				let left = element.scrollLeft
				let top = element.scrollTop
				let uncertain = false

				if (request.row && rowIndex >= 0) {
					const mounted = findItem(root, ROW, 'rowId', request.row.id)
					const bounds = mounted?.getBoundingClientRect()
					const body = root.querySelector<HTMLElement>('[data-slot="tbody"]')
					const topBand = bandHeight(root, 'top')
					let target: Bounds | undefined
					if (bounds && bounds.height > 0) {
						const start = top + bounds.top - port.top
						target = { start, end: start + bounds.height }
					} else if (rowVirtualizer && body) {
						// Initialize the cache when the scrollport just mounted and the first window
						// has yet to materialize. Item coordinates are relative to the body flow.
						rowVirtualizer.getTotalSize()
						const item = rowVirtualizer.measurementsCache[rowIndex]
						if (item) {
							const creating = elementHeight(body.querySelector('[data-creating-row]'))
							const origin =
								top +
								body.getBoundingClientRect().top -
								port.top +
								topBand +
								creating -
								rowVirtualizer.options.scrollMargin
							target = { start: origin + item.start, end: origin + item.end }
							uncertain = true
						}
					}
					if (!target) return
					top = alignedScrollOffset(
						{
							offset: top,
							maximum: element.scrollHeight - element.clientHeight,
							size: element.clientHeight,
							insets: {
								start: topBand + elementHeight(root.querySelector('[data-slot="thead"][data-sticky="true"]')),
								end:
									bandHeight(root, 'bottom') +
									elementHeight(root.querySelector('[data-slot="tfoot"][data-sticky="true"]')),
							},
						},
						target,
						request.row.align,
					)
				}

				if (request.column && column?.pin === false) {
					const offset = logicalScrollLeft(element, table.grid.direction)
					const mounted =
						findItem(root, LEAF_HEADER, 'columnId', request.column.id) ??
						findItem(root, '[data-slot="td"][data-column-id]', 'columnId', request.column.id)
					const bounds = mounted?.getBoundingClientRect()
					let target: Bounds
					if (bounds?.width) {
						const start = offset + (rtl ? port.right - bounds.right : bounds.left - port.left)
						target = { start, end: start + bounds.width }
					} else {
						target = { start: column.offset, end: column.offset + column.width }
						uncertain = true
					}
					left =
						sign *
						alignedScrollOffset(
							{
								offset,
								maximum: element.scrollWidth - element.clientWidth,
								size: element.clientWidth,
								insets: { start: geometry.startWidth, end: geometry.endWidth },
							},
							target,
							request.column.align,
						)
				}

				const moves = Math.abs(top - element.scrollTop) > 0.5 || Math.abs(left - element.scrollLeft) > 0.5
				if (moves) {
					const behavior = uncertain || dynamicCell || frames > 0 ? 'instant' : request.behavior
					isSmooth = behavior === 'smooth'
					element.scrollTo({ top, left, behavior })
				}
				if (isSmooth) {
					nextFrame = browser.requestAnimationFrame(apply)
					return
				}
				if (frames >= MAX_CORRECTIONS || (!uncertain && !dynamicCell && frames === 0)) return
				settledFrames = moves || uncertain ? 0 : settledFrames + 1
				if (settledFrames >= 2) return
				frames += 1
				nextFrame = browser.requestAnimationFrame(apply)
			}

			apply()
		})
		const cancelOnBar = (event: PointerEvent) => {
			if (event.target === element) cancel()
		}
		const cancelOnKey = (event: KeyboardEvent) => {
			if (event.target === element && !event.defaultPrevented && isScrollKey(event.key)) cancel()
		}
		const finishSmooth = () => {
			if (!isSmooth) return
			isSmooth = false
			cancelFrame()
		}
		const controller = new AbortController()
		const { signal } = controller
		element.addEventListener('wheel', cancel, { signal, passive: true })
		element.addEventListener('touchstart', cancel, { signal, passive: true })
		element.addEventListener('pointerdown', cancelOnBar, { signal })
		element.addEventListener('keydown', cancelOnKey, { signal })
		element.addEventListener('scrollend', finishSmooth, { signal })
		return () => {
			detach()
			cancel()
			controller.abort()
		}
	}, [element, rowVirtualizer, table])
}
