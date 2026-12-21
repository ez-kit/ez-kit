/** Position of a target within the space left by sticky rows or pinned columns. */
export type GridScrollAlignment = 'start' | 'center' | 'end' | 'auto'

export type GridScrollOptions = {
	align?: GridScrollAlignment
	behavior?: 'instant' | 'smooth'
}

export type GridScrollCellOptions = Omit<GridScrollOptions, 'align'> & {
	align?: { row?: GridScrollAlignment; column?: GridScrollAlignment }
}

/** Scroll to an available item by ID without moving focus or changing table state. */
export type DataGridScroll = {
	toRow: (id: string, options?: GridScrollOptions) => void
	toColumn: (id: string, options?: GridScrollOptions) => void
	toCell: (rowId: string, columnId: string, options?: GridScrollCellOptions) => void
}

export type ScrollRequest = {
	row?: { id: string; align: GridScrollAlignment }
	column?: { id: string; align: GridScrollAlignment }
	behavior: 'instant' | 'smooth'
}

type ScrollConnection = {
	run: ((request: ScrollRequest) => void) | undefined
	revision: number
}

const scrollports = new WeakMap<DataGridScroll, ScrollConnection>()
const scrollKeys = new Set([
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

export function isScrollKey(key: string): boolean {
	return scrollKeys.has(key)
}

/** Scroll commands remain available before an adapter connects a viewport. */
export function createGridScroll(): DataGridScroll {
	const connection: ScrollConnection = { run: undefined, revision: 0 }
	const request = (next: ScrollRequest): void => {
		connection.revision++
		connection.run?.(next)
	}
	const scroll: DataGridScroll = {
		toRow(id, { align = 'auto', behavior = 'instant' } = {}) {
			request({ row: { id, align }, behavior })
		},
		toColumn(id, { align = 'auto', behavior = 'instant' } = {}) {
			request({ column: { id, align }, behavior })
		},
		toCell(rowId, columnId, { align, behavior = 'instant' } = {}) {
			request({
				row: { id: rowId, align: align?.row ?? 'auto' },
				column: { id: columnId, align: align?.column ?? 'auto' },
				behavior,
			})
		},
	}
	scrollports.set(scroll, connection)
	return scroll
}

export function attachGridScroll(scroll: DataGridScroll, run: (request: ScrollRequest) => void): () => void {
	const connection = scrollports.get(scroll)
	if (connection) connection.run = run
	return () => {
		if (connection?.run === run) connection.run = undefined
	}
}

export function scrollRequestRevision(scroll: DataGridScroll): number {
	return scrollports.get(scroll)?.revision ?? 0
}
