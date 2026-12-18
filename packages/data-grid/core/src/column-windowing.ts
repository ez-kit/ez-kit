import { canDropColumn } from './features/ordering/drop'
import { GridDirection } from './types'

import type { ColumnPinSide, ColumnWidthDef } from './column/types'
import type { ColumnOrderingTable } from './features/ordering/ordering'
import type { ColumnSizingState } from '@tanstack/table-core'

type LayoutColumn = {
	id: string
	getSize: () => number
	getIsPinned: () => ColumnPinSide | false
	columnDef: {
		enableResizing?: boolean
		meta?: { width?: ColumnWidthDef; isSystemColumn?: boolean }
	}
}

type ColumnGeometryTable<TColumn extends LayoutColumn> = {
	store: { state: { columnSizing: ColumnSizingState } }
	getStartVisibleLeafColumns: () => readonly TColumn[]
	getCenterVisibleLeafColumns: () => readonly TColumn[]
	getEndVisibleLeafColumns: () => readonly TColumn[]
}

export type ColumnTrack<TColumn extends LayoutColumn = LayoutColumn> = {
	id: string
	column: TColumn
	index: number
	centerIndex: number | null
	/** Logical start relative to the complete table, including start-pinned tracks. */
	offset: number
	/** The track's width when the table overflows. Adaptive fit is left to CSS. */
	width: number
	pin: 'start' | 'end' | false
}

export type ColumnGeometry<TColumn extends LayoutColumn = LayoutColumn> = {
	columns: readonly ColumnTrack<TColumn>[]
	start: readonly ColumnTrack<TColumn>[]
	center: readonly ColumnTrack<TColumn>[]
	end: readonly ColumnTrack<TColumn>[]
	byId: ReadonlyMap<string, ColumnTrack<TColumn>>
	startWidth: number
	endWidth: number
	totalWidth: number
}

export type ColumnRange = {
	/** Half-open center range, including overscan. */
	start: number
	end: number
	fits: boolean
}

export type ColumnWindow<TColumn extends LayoutColumn = LayoutColumn> = ColumnRange & {
	mountedIndexById: ReadonlyMap<string, number>
	tracks: readonly ColumnTrack<TColumn>[]
	byId: ReadonlyMap<string, ColumnTrack<TColumn>>
}

type CachedGeometry<TColumn extends LayoutColumn> = {
	start: readonly TColumn[]
	center: readonly TColumn[]
	end: readonly TColumn[]
	sizing: ColumnSizingState
	geometry: ColumnGeometry<TColumn>
}

// The row type follows the table instance used as the key. A weak key also keeps replaced
// instances and their column models eligible for collection after disposal.
const geometryCache = /* @__PURE__ */ new WeakMap<object, unknown>()

/** Snapshot the visual order and track prefixes once per column layout change. */
export function getColumnGeometry<TColumn extends LayoutColumn>(
	table: ColumnGeometryTable<TColumn>,
): ColumnGeometry<TColumn> {
	const { columnSizing } = table.store.state
	const startColumns = table.getStartVisibleLeafColumns()
	const centerColumns = table.getCenterVisibleLeafColumns()
	const endColumns = table.getEndVisibleLeafColumns()
	const cached = geometryCache.get(table) as CachedGeometry<TColumn> | undefined
	if (
		cached?.start === startColumns &&
		cached.center === centerColumns &&
		cached.end === endColumns &&
		cached.sizing === columnSizing
	) {
		return cached.geometry
	}

	const start: ColumnTrack<TColumn>[] = []
	const center: ColumnTrack<TColumn>[] = []
	const end: ColumnTrack<TColumn>[] = []
	const byId = new Map<string, ColumnTrack<TColumn>>()
	let totalWidth = 0
	let startWidth = 0
	let endWidth = 0

	// The region arrays already encode pin membership. Rechecking it with getIsPinned
	// would scan the pin ID arrays once per track when many columns are pinned.
	const centerEnd = startColumns.length + centerColumns.length
	const columns = [...startColumns, ...centerColumns, ...endColumns].map((column, index) => {
		const pin = index < startColumns.length ? 'start' : index < centerEnd ? false : 'end'
		const width = getColumnTrackFloor(column, columnSizing, pin !== false)
		const track: ColumnTrack<TColumn> = {
			id: column.id,
			column,
			index,
			centerIndex: pin === false ? center.length : null,
			offset: totalWidth,
			width,
			pin,
		}
		totalWidth += width
		byId.set(column.id, track)
		if (pin === 'start') {
			start.push(track)
			startWidth += width
		} else if (pin === 'end') {
			end.push(track)
			endWidth += width
		} else {
			center.push(track)
		}
		return track
	})

	const geometry = { columns, start, center, end, byId, startWidth, endWidth, totalWidth }
	geometryCache.set(table, {
		start: startColumns,
		center: centerColumns,
		end: endColumns,
		sizing: columnSizing,
		geometry,
	})
	return geometry
}

/** Find the first track starting at or after the boundary, or the first ending after it. */
function findBoundary<TColumn extends LayoutColumn>(
	tracks: readonly ColumnTrack<TColumn>[],
	boundary: number,
	edge: 'start' | 'end',
): number {
	let low = 0
	let high = tracks.length
	while (low < high) {
		const middle = (low + high) >>> 1
		const track = tracks[middle]
		if (track === undefined) break
		const before = edge === 'start' ? track.offset < boundary : track.offset + track.width <= boundary
		if (before) low = middle + 1
		else high = middle
	}
	return low
}

function clamp(value: number, max: number): number {
	return Math.max(0, Math.min(value, max))
}

function toLogicalScrollOffset(offset: number, extent: number, direction: 'ltr' | 'rtl'): number {
	return clamp(direction === 'rtl' ? -offset : offset, extent)
}

function toPhysicalScrollOffset(offset: number, extent: number, direction: 'ltr' | 'rtl'): number {
	const logical = clamp(offset, extent)
	return direction === 'rtl' ? -logical : logical
}

function getColumnRange<TColumn extends LayoutColumn>(
	geometry: ColumnGeometry<TColumn>,
	offset: number,
	viewportWidth: number,
	overscan: number,
): ColumnRange {
	const { center, startWidth, endWidth, totalWidth } = geometry
	// clientWidth is integral. A fractional remainder under half a CSS pixel can fit without
	// producing any browser scroll range; prefer the native adaptive template at this boundary.
	if (viewportWidth > 0 && totalWidth <= viewportWidth + 0.5) {
		return { start: 0, end: center.length, fits: true }
	}

	const extra = Math.max(0, Math.floor(overscan))
	if (viewportWidth <= 0) {
		// Server, first client render and hidden scrollports use the same bounded leading window.
		return { start: 0, end: Math.min(center.length, extra + 1), fits: false }
	}
	const freeWidth = viewportWidth - startWidth - endWidth
	if (freeWidth <= 0) return { start: 0, end: 0, fits: false }

	const first = clamp(offset, totalWidth - viewportWidth) + startWidth
	const start = findBoundary(center, first, 'end')
	const end = findBoundary(center, first + freeWidth, 'start')
	return { start: Math.max(0, start - extra), end: Math.min(center.length, end + extra), fits: false }
}

/** Materialize mounted IDs only after the numeric range or its layout changes. */
function materializeColumnWindow<TColumn extends LayoutColumn>(
	geometry: ColumnGeometry<TColumn>,
	range: ColumnRange,
	heldColumnIds?: readonly string[],
): ColumnWindow<TColumn> {
	if (range.fits) {
		return {
			...range,
			tracks: geometry.columns,
			byId: geometry.byId,
			mountedIndexById: new Map(geometry.columns.map(({ id, index }) => [id, index])),
		}
	}

	const { start, end } = range
	const tracks = geometry.center.slice(start, end)
	if (heldColumnIds && heldColumnIds.length > 0) {
		for (const id of new Set(heldColumnIds)) {
			const held = geometry.byId.get(id)
			if (held && held.centerIndex !== null && (held.centerIndex < start || held.centerIndex >= end)) {
				tracks.push(held)
			}
		}
		tracks.sort((left, right) => left.index - right.index)
	}
	const mounted = [...geometry.start, ...tracks, ...geometry.end]
	return {
		...range,
		tracks: mounted,
		byId: new Map(mounted.map((track) => [track.id, track])),
		mountedIndexById: new Map(mounted.map(({ id }, index) => [id, index])),
	}
}

type ColumnAnchor<TColumn extends LayoutColumn> = {
	center: readonly ColumnTrack<TColumn>[]
	index: number
	displacement: number
}

function captureColumnAnchor<TColumn extends LayoutColumn>(
	geometry: ColumnGeometry<TColumn>,
	offset: number,
	viewportWidth: number,
): ColumnAnchor<TColumn> | undefined {
	const { center, startWidth, endWidth, totalWidth } = geometry
	if (viewportWidth <= startWidth + endWidth || totalWidth <= viewportWidth) return undefined
	const leading = clamp(offset, totalWidth - viewportWidth) + startWidth
	const index = findBoundary(center, leading, 'end')
	const track = center[index]
	if (track === undefined) return undefined
	return { center, index, displacement: leading - track.offset }
}

function restoreColumnAnchor<TColumn extends LayoutColumn>(
	anchor: ColumnAnchor<TColumn> | undefined,
	geometry: ColumnGeometry<TColumn>,
	viewportWidth: number,
): number {
	if (!anchor) return 0
	const { center, index, displacement } = anchor
	for (let distance = 0; index + distance < center.length || index - distance >= 0; distance++) {
		// Prefer the next column when both old neighbors are equally close to the anchor.
		const following = center[index + distance]
		const preceding = distance === 0 ? undefined : center[index - distance]
		for (const neighbor of [following, preceding]) {
			if (!neighbor) continue
			const track = geometry.byId.get(neighbor.id)
			if (track?.centerIndex == null) continue
			const offset = track.offset - geometry.startWidth + clamp(displacement, track.width)
			return clamp(offset, geometry.totalWidth - viewportWidth)
		}
	}
	return 0
}

/**
 * Whether a column keeps an exact width rather than filling the grid's free width:
 * - its author named a starting width (`width: 60`, `width: { default: 60 }`);
 * - it is pinned or a system column — sticky offsets depend on exact widths;
 * - it has `resizing: false`, which pins its width;
 * - the user has resized it (an entry in `columnSizing`), which a drag does to every column so
 *   that it moves the one being dragged and no neighbour.
 */
function isFixedTrack(col: LayoutColumn, columnSizing: ColumnSizingState, pinned?: boolean): boolean {
	const { meta, enableResizing } = col.columnDef
	return (
		meta?.width?.default !== undefined ||
		(pinned ?? Boolean(col.getIsPinned())) ||
		Boolean(meta?.isSystemColumn) ||
		enableResizing === false ||
		Object.hasOwn(columnSizing, col.id)
	)
}

/**
 * The narrowest a filling column gets: its `min`, or TanStack's default width when it names
 * none — a column with neither would otherwise be crushed to TanStack's 20px floor before the
 * grid scrolls.
 */
function getFillFloor(col: LayoutColumn): number {
	return col.columnDef.meta?.width?.min ?? col.getSize()
}

/** The physical track width when the table has no free space to distribute. */
function getColumnTrackFloor(column: LayoutColumn, columnSizing: ColumnSizingState, pinned?: boolean): number {
	return isFixedTrack(column, columnSizing, pinned) ? column.getSize() : getFillFloor(column)
}

/** Index the header partition once per model change, including placeholder spans. */
function indexHeaderColumns<THeader extends { colSpan: number }>(headers: readonly THeader[]): readonly THeader[] {
	return headers.flatMap((header) => Array<THeader>(header.colSpan).fill(header))
}

type HeaderTrack = { index: number; pin: ColumnPinSide | false }
type HeaderPlacement<THeader, TTrack> = {
	header: THeader
	placement: { start: number; span: number; mountedCount: number }
	pinEdge: TTrack
}

/** Intersect an ordered window with the partition, splitting fragments at pin boundaries. */
function placeHeaderTracks<THeader extends object, TTrack extends HeaderTrack>(
	headerIndex: readonly THeader[],
	tracks: readonly TTrack[],
): HeaderPlacement<THeader, TTrack>[] {
	const fragments: HeaderPlacement<THeader, TTrack>[] = []
	let previous: HeaderPlacement<THeader, TTrack> | undefined
	for (const track of tracks) {
		const header = headerIndex[track.index]
		if (header === undefined) continue
		if (previous?.header === header && previous.pinEdge.pin === track.pin) {
			previous.placement.span = track.index - previous.placement.start + 1
			previous.placement.mountedCount++
			if (track.pin === 'end') previous.pinEdge = track
		} else {
			previous = { header, placement: { start: track.index, span: 1, mountedCount: 1 }, pinEdge: track }
			fragments.push(previous)
		}
	}
	return fragments
}

type AxisBounds = { start: number; end: number }
type ScrollAxis = { offset: number; maximum: number; size: number; insets: AxisBounds }

/** An oversized target covering the unobscured region is already visible for auto alignment. */
function alignedScrollOffset(axis: ScrollAxis, target: AxisBounds, align: 'auto' | 'start' | 'center' | 'end'): number {
	const fromStart = target.start - axis.insets.start
	const fromEnd = target.end - axis.size + axis.insets.end
	let result = axis.offset
	if (align === 'start') result = fromStart
	else if (align === 'end') result = fromEnd
	else if (align === 'center') result = (fromStart + fromEnd) / 2
	else if ((axis.offset < fromStart && axis.offset < fromEnd) || (axis.offset > fromStart && axis.offset > fromEnd)) {
		result = Math.abs(fromStart - axis.offset) < Math.abs(fromEnd - axis.offset) ? fromStart : fromEnd
	}
	return clamp(result, axis.maximum)
}

type LogicalCellMove = {
	rowIndex: number
	columnIndex: number
	columnSpan: number
	rowCount: number
	columnCount: number
	key: string
	all: boolean
	rtl: boolean
}

const PAGE_ROWS = 10

/** Resolve keyboard movement in the full logical grid, including a grouped cell's span. */
function moveCellIndex({ rowIndex, columnIndex, columnSpan, rowCount, columnCount, key, all, rtl }: LogicalCellMove) {
	let row = rowIndex
	let column = columnIndex
	switch (key) {
		case 'ArrowRight':
		case 'ArrowLeft':
			column += key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? columnSpan : -1
			break
		case 'ArrowDown':
			row++
			break
		case 'ArrowUp':
			row--
			break
		case 'PageDown':
			row += PAGE_ROWS
			break
		case 'PageUp':
			row -= PAGE_ROWS
			break
		case 'Home':
			column = 0
			if (all) row = 0
			break
		case 'End':
			column = columnCount - 1
			if (all) row = rowCount - 1
			break
		default:
			return undefined
	}
	return { rowIndex: clamp(row, rowCount - 1), columnIndex: clamp(column, columnCount - 1) }
}

function stepColumnDrag(
	table: ColumnGeometryTable<LayoutColumn> & ColumnOrderingTable & { grid: { direction: GridDirection } },
	sourceId: string,
	targetId: string,
	direction: 'left' | 'right' | 'cancel',
): string | undefined {
	if (direction === 'cancel') return sourceId
	const { byId, columns } = getColumnGeometry(table)
	const target = byId.get(targetId)
	if (!target || !byId.has(sourceId)) return
	const rtl = table.grid.direction === GridDirection.Rtl
	const next = columns[target.index + ((direction === 'right') !== rtl ? 1 : -1)]
	if (next && (next.id === sourceId || canDropColumn(table, sourceId, next.id))) return next.id
}

/** DOM-independent column tracks, visible windows and scroll anchors for grid renderers. */
export const columnWindowing = {
	getColumnGeometry,
	getColumnRange,
	materializeColumnWindow,
	captureColumnAnchor,
	restoreColumnAnchor,
	isFixedTrack,
	getColumnTrackFloor,
	indexHeaderColumns,
	placeHeaderTracks,
	toLogicalScrollOffset,
	toPhysicalScrollOffset,
	alignedScrollOffset,
	moveCellIndex,
	stepColumnDrag,
} as const
