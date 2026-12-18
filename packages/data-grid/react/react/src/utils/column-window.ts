import { columnWindowing } from '@ez-kit/data-grid-core'

import type { GridFeatures } from '../types'
import type {
	ColumnGeometry as CoreGeometry,
	ColumnTrack as CoreTrack,
	ColumnWindow as CoreWindow,
	GridDirection,
} from '@ez-kit/data-grid-core'
import type { Column } from '@tanstack/table-core'

export type { ColumnRange } from '@ez-kit/data-grid-core'
export type ColumnGeometry<TRow extends object> = CoreGeometry<Column<GridFeatures, TRow>>
export type ColumnTrack<TRow extends object> = CoreTrack<Column<GridFeatures, TRow>>
export type ColumnWindow<TRow extends object> = CoreWindow<Column<GridFeatures, TRow>>

export const getColumnGeometry: (typeof columnWindowing)['getColumnGeometry'] = columnWindowing.getColumnGeometry
export const { getColumnRange, materializeColumnWindow, captureColumnAnchor, restoreColumnAnchor } = columnWindowing

type ScrollBounds = Pick<HTMLElement, 'scrollLeft' | 'clientWidth' | 'scrollWidth'>
type ScrollElement = ScrollBounds & { scrollTo?(options: ScrollToOptions): void }

export function logicalScrollLeft(element: ScrollBounds, direction: GridDirection): number {
	return columnWindowing.toLogicalScrollOffset(element.scrollLeft, element.scrollWidth - element.clientWidth, direction)
}

export function setLogicalScrollLeft(
	element: ScrollElement,
	direction: GridDirection,
	offset: number,
	behavior: ScrollBehavior = 'instant',
): void {
	const left = columnWindowing.toPhysicalScrollOffset(offset, element.scrollWidth - element.clientWidth, direction)
	if (element.scrollTo) element.scrollTo({ left, behavior })
	else element.scrollLeft = left
}
