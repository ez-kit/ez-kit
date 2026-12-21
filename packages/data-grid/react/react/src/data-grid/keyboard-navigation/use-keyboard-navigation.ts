import { GridDirection } from '@ez-kit/data-grid-core'
import { useCallback, useRef } from 'react'

import { isTextEntryTarget } from '../../utils/text-entry-target'
import { useSafeLayoutEffect } from '../../utils/use-safe-layout-effect'
import { ANY_DRAGGING_SELECTOR } from '../dnd/dragging-attrs'
import { scrollRequestRevision } from '../grid-scroll'

import { cellOf, firstFocusableIn, focusablesIn, navigableCells, ROVING_ATTR } from './dom'
import { findLogicalCell, logicalAddressOf, logicalCellOf, logicalMove } from './logical-navigation'

import type { LogicalCell } from './logical-navigation'
import type { DataTable, GridFeatures } from '../../types'
import type { KeyboardEvent, FocusEvent, RefObject } from 'react'

export type GridNavigationProps = {
	role?: 'grid'
	onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
	onKeyDownCapture?: (event: KeyboardEvent<HTMLElement>) => void
	onFocus?: (event: FocusEvent<HTMLElement>) => void
}

type Options<TRow extends object> = {
	enabled: boolean
	rootRef: RefObject<HTMLElement | null>
	scrollElement: HTMLElement | null
	direction: GridDirection
	table: DataTable<GridFeatures, TRow>
	isWindowed: boolean
}

/** Shadcn owns a native roving stop. Both kits reveal explicit logical targets in a window. */
export function useGridKeyboardNavigation<TRow extends object>({
	enabled,
	rootRef,
	scrollElement,
	direction,
	table,
	isWindowed,
}: Options<TRow>): GridNavigationProps {
	const logicalAddress = useRef<LogicalCell | undefined>(undefined)
	const focusFrame = useRef(0)

	const applyTabStop = useCallback(() => {
		const root = rootRef.current?.querySelector<HTMLElement>('[data-slot="table"]')
		if (!root) return
		const cells = navigableCells(root)
		const active = cellOf(root.ownerDocument.activeElement)
		const last = logicalAddress.current && findLogicalCell(root, table, logicalAddress.current)
		const target = active && root.contains(active) ? active : (last ?? cells[0])
		for (const cell of cells) {
			const current = cell === target
			cell.toggleAttribute(ROVING_ATTR, current)
			const index = current ? 0 : -1
			if (cell.tabIndex !== index) cell.tabIndex = index
			const controlIndex = cell === active && root.ownerDocument.activeElement !== cell ? 0 : -1
			for (const control of focusablesIn(cell)) {
				if (control.tabIndex !== controlIndex) control.tabIndex = controlIndex
			}
		}
	}, [rootRef, table])

	useSafeLayoutEffect(() => {
		if (enabled) applyTabStop()
	})

	const cancelReveal = useCallback(() => {
		if (focusFrame.current) window.cancelAnimationFrame(focusFrame.current)
		focusFrame.current = 0
	}, [])

	// A window can replace items without re-rendering its table shell.
	useSafeLayoutEffect(() => {
		if (!isWindowed || !scrollElement) return
		const observer = enabled ? new MutationObserver(applyTabStop) : undefined
		observer?.observe(scrollElement, { childList: true, subtree: true })
		const controller = new AbortController()
		const { signal } = controller
		scrollElement.addEventListener('wheel', cancelReveal, { signal, passive: true })
		scrollElement.addEventListener('touchstart', cancelReveal, { signal, passive: true })
		scrollElement.addEventListener('pointerdown', cancelReveal, { signal })
		return () => {
			cancelReveal()
			observer?.disconnect()
			controller.abort()
		}
	}, [applyTabStop, cancelReveal, enabled, isWindowed, scrollElement])

	const onKeyDown = useCallback(
		(event: KeyboardEvent<HTMLElement>) => {
			if (event.defaultPrevented || event.altKey) return
			const grid = event.currentTarget
			if (event.key === 'Tab') {
				cancelReveal()
				return
			}
			if (grid.querySelector(ANY_DRAGGING_SELECTOR)) return
			const cell = logicalCellOf(grid, event.target)
			if (!cell || !logicalAddressOf(cell)) return
			if (event.target !== cell) {
				if (enabled && event.key === 'Escape' && !cell.hasAttribute('data-grid-editor')) {
					event.preventDefault()
					cell.focus()
				}
				return
			}
			if (isTextEntryTarget(event)) return
			if (enabled && (event.key === 'Enter' || event.key === 'F2')) {
				const control = firstFocusableIn(cell)
				if (!control) return
				event.preventDefault()
				control.focus()
				return
			}

			const target = logicalMove(
				grid,
				table,
				cell,
				event.key,
				event.ctrlKey || event.metaKey,
				direction === GridDirection.Rtl,
			)
			if (!target) return
			cancelReveal()
			if (isWindowed) {
				if ('rowId' in target) table.scroll.toCell(target.rowId, target.columnId)
				else table.scroll.toColumn(target.columnId)
			}
			const model = table.getRowModel()
			const revision = scrollRequestRevision(table.scroll)
			const columns = table.getVisibleLeafColumns()
			const document = grid.ownerDocument
			const source = document.activeElement
			let remaining = isWindowed ? 12 : 1
			const focus = () => {
				focusFrame.current = 0
				if (
					!grid.isConnected ||
					table.getRowModel() !== model ||
					table.getVisibleLeafColumns() !== columns ||
					scrollRequestRevision(table.scroll) !== revision
				)
					return
				const active = document.activeElement
				if (active !== source && active !== document.body && active !== grid) return
				const destination = findLogicalCell(grid, table, target)
				if (destination) destination.focus({ preventScroll: isWindowed })
				else if (--remaining > 0) focusFrame.current = window.requestAnimationFrame(focus)
			}
			focus()
			event.preventDefault()
			if (!enabled) event.stopPropagation()
		},
		[cancelReveal, direction, enabled, isWindowed, table],
	)

	const onFocus = useCallback(
		(event: FocusEvent<HTMLElement>) => {
			const cell = cellOf(event.target)
			if (!cell) return
			logicalAddress.current = logicalAddressOf(cell)
			applyTabStop()
		},
		[applyTabStop],
	)

	if (!enabled) return isWindowed ? { onKeyDownCapture: onKeyDown } : {}
	return { role: 'grid', onKeyDown, onFocus }
}
