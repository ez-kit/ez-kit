import { isFixedTrack } from './column-size-vars'
import { getColumnGeometry } from './column-window'

import type { DataTable, GridFeatures } from '../types'
import type { Header } from '@tanstack/table-core'

const TABLE_SELECTOR = '[data-slot="table"]'
const HEADER_CELL_SELECTOR = '[data-slot="thead"] [data-slot="th"]'
const SCROLLPORT_SELECTOR = '[data-scrollport~="x"]'
const RELEASE_EVENTS = ['mouseup', 'touchend', 'touchcancel'] as const

type ColumnWidths = Record<string, number>

/**
 * Freeze every flexible track at its rendered width before TanStack seeds the drag. An entry
 * is necessary even when the rendered width equals the starting size: otherwise the track
 * would still flex when the drag changes how much space is available to its neighbours.
 *
 * The last header row contains the leaf cells. A windowed row retains the full CSS template,
 * so the browser's resolved tracks are also available for columns without mounted headers.
 * At overflow those tracks are their floors if the kit cannot report resolved track pixels.
 */
export function freezeRenderedWidths<TRow extends object>(
	table: DataTable<GridFeatures, TRow>,
	from: Element,
): ColumnWidths {
	const tableEl = from.closest(TABLE_SELECTOR)
	if (tableEl === null) return {}
	const geometry = getColumnGeometry(table)
	const { columnSizing } = table.store.state
	const headerCells = Array.from(tableEl.querySelectorAll<HTMLElement>(HEADER_CELL_SELECTOR)).filter(
		(cell) => cell.closest(TABLE_SELECTOR) === tableEl,
	)
	const byId = new Map(headerCells.map((cell) => [cell.dataset.columnId, cell]))
	const leafRow = headerCells.at(-1)?.parentElement
	const template = leafRow && tableEl.ownerDocument.defaultView?.getComputedStyle(leafRow).gridTemplateColumns
	const widths = template ? template.trim().split(/\s+/) : []
	const completeTemplate = widths.length === geometry.columns.length && widths.every((width) => width.endsWith('px'))
	const viewportWidth = tableEl.closest(SCROLLPORT_SELECTOR)?.clientWidth ?? 0
	const overflows = viewportWidth > 0 && geometry.totalWidth > viewportWidth + 0.5

	const rendered = Object.create(null) as ColumnWidths
	for (const { id, index, width: floor, column, pin } of geometry.columns) {
		if (isFixedTrack(column, columnSizing, pin !== false)) continue
		let measured = completeTemplate
			? Number.parseFloat(widths[index] ?? '')
			: (byId.get(id)?.getBoundingClientRect().width ?? 0)
		if (measured <= 0 && overflows) measured = floor
		if (measured > 0) rendered[id] = Math.round(measured * 100) / 100
	}

	if (Object.keys(rendered).length > 0) table.setColumnSizing((old) => ({ ...old, ...rendered }))
	return rendered
}

/**
 * Takes back what {@link freezeRenderedWidths} wrote when the press on `header`'s handle never
 * became a drag, once the pointer comes up.
 *
 * A press that does not move the column is not a resize, and must not leave the grid fixed at the
 * widths it happened to render at. A drag that did move it keeps every frozen width: that is what
 * stops the columns around it from refilling. Call this **after** starting TanStack's resize, so
 * its own release listener — which commits the final width in `onEnd` mode — runs first.
 */
export function releaseUnmovedWidths<TRow extends object>(
	table: DataTable<GridFeatures, TRow>,
	header: Header<GridFeatures, TRow>,
	frozen: ColumnWidths,
	doc: Document,
): void {
	if (Object.keys(frozen).length === 0) return
	const dragged = header.getLeafHeaders().map(({ column }) => column)
	const startWidths = dragged.map((column) => column.getSize())

	const release = (): void => {
		for (const type of RELEASE_EVENTS) doc.removeEventListener(type, release)
		const hasMoved = dragged.some((column, index) => column.getSize() !== startWidths[index])
		if (hasMoved) return
		table.setColumnSizing((old) => {
			const kept = Object.entries(old).filter(([id, width]) => frozen[id] !== width)
			return kept.length === Object.keys(old).length ? old : Object.fromEntries(kept)
		})
	}
	for (const type of RELEASE_EVENTS) doc.addEventListener(type, release)
}
