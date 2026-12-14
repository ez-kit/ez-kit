import { columnWindowing, GridDirection } from '@ez-kit/data-grid-core'

import { getColumnGeometry, logicalScrollLeft } from '../utils/column-window'
import { getRowDropOrder } from '../utils/row-drop-order'
import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

import { attachGridScroll } from './grid-scroll'

import type { ScrollRequest } from './grid-scroll'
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
const LEAF_HEADER = '[data-slot="thead"] :is(tr, [data-slot="tr"]):last-child [data-slot="th"][data-column-id]'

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
const SCROLL_KEYS = new Set([
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'PageUp',
	'PageDown',
	'Home',
	'End',
	' ',
])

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
		function cancel(): void {
			if (nextFrame) browser?.cancelAnimationFrame(nextFrame)
			nextFrame = 0
			if (!isSmooth) return
			isSmooth = false
			element?.scrollTo({ top: element.scrollTop, left: element.scrollLeft, behavior: 'instant' })
		}

		const detach = attachGridScroll(table.scroll, (request) => {
			cancel()
			const rows = table.getRowModel().rows
			const { rowPinning } = table.store.state
			const geometry = getColumnGeometry(table)
			const row = request.row && getRowDropOrder(table).find((candidate) => candidate.id === request.row?.id)
			const column = request.column && geometry.byId.get(request.column.id)

			// A two-axis request is atomic with respect to target availability.
			if ((request.row && !row) || (request.column && !column)) return

			const root = element.querySelector<HTMLElement>(TABLE)
			if (!root) return
			const centerRows = table.options.enableRowPinning ? table.getCenterRows() : rows
			const rowIndex = row ? centerRows.indexOf(row) : -1
			const rtl = table.grid.direction === GridDirection.Rtl
			const sign = rtl ? -1 : 1
			const dynamicCell =
				request.row !== undefined && request.column !== undefined && table.grid.virtualization?.row?.dynamic === true
			let frames = 0
			let settledFrames = 0

			const isCurrent = () =>
				root.isConnected &&
				table.getRowModel().rows === rows &&
				getColumnGeometry(table) === geometry &&
				table.store.state.rowPinning === rowPinning &&
				(table.grid.direction === GridDirection.Rtl) === rtl

			const watchSmooth = () => {
				nextFrame = 0
				if (!isSmooth) return
				if (!isCurrent()) {
					cancel()
					return
				}
				if (++frames >= MAX_SMOOTH_FRAMES) {
					isSmooth = false
					return
				}
				nextFrame = browser.requestAnimationFrame(watchSmooth)
			}

			const apply = (request: ScrollRequest): void => {
				nextFrame = 0
				if (!element.isConnected || !isCurrent()) return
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
					nextFrame = browser.requestAnimationFrame(watchSmooth)
					return
				}
				if (frames >= MAX_CORRECTIONS || (!uncertain && !dynamicCell && frames === 0)) return
				settledFrames = moves || uncertain ? 0 : settledFrames + 1
				if (settledFrames >= 2) return
				frames += 1
				nextFrame = browser.requestAnimationFrame(() => {
					apply(request)
				})
			}

			apply(request)
		})
		const cancelOnBar = (event: PointerEvent) => {
			if (event.target === element) cancel()
		}
		const cancelOnKey = (event: KeyboardEvent) => {
			if (event.target === element && !event.defaultPrevented && SCROLL_KEYS.has(event.key)) cancel()
		}
		const finishSmooth = () => {
			if (!isSmooth) return
			isSmooth = false
			if (nextFrame) browser.cancelAnimationFrame(nextFrame)
			nextFrame = 0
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
