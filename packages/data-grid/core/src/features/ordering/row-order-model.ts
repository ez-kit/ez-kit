import { advanceDragProjection, DragPlacement, projectDragOrder } from './project-drag-order'
import { getRowDropIndex, getRowDropOrder, getRowIndexMap } from './row-display-order'
import { getVirtualRowEntries, resolveVirtualWindowPads } from './virtual-row-entries'

/** DOM-independent row order and temporary drag displacement for grid renderers. */
export const rowOrderModel = {
	advanceDragProjection,
	DragPlacement,
	projectDragOrder,
	getRowDropIndex,
	getRowDropOrder,
	getRowIndexMap,
	getVirtualRowEntries,
	resolveVirtualWindowPads,
} as const
