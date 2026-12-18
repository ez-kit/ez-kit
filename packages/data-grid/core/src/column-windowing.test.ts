import { columnPinningFeature, columnSizingFeature, columnVisibilityFeature, tableFeatures } from '@tanstack/table-core'
import { describe, expect, it, vi } from 'vitest'

import { columnWindowing } from './column-windowing'
import { createTable } from './create-table'

import type { ColumnWidthDef } from './column/types'
import type { ColumnGeometry } from './column-windowing'

const { captureColumnAnchor, getColumnGeometry, getColumnRange, materializeColumnWindow, restoreColumnAnchor } =
	columnWindowing

function getColumnWindow(
	geometry: ColumnGeometry,
	offset: number,
	viewportWidth: number,
	overscan: number,
	heldColumnIds?: readonly string[],
) {
	return materializeColumnWindow(geometry, getColumnRange(geometry, offset, viewportWidth, overscan), heldColumnIds)
}

type Definition = {
	id: string
	width: number
	pin?: 'start' | 'end'
	configured?: ColumnWidthDef
	resizable?: false
	system?: boolean
}

function makeTable(definitions: Definition[], columnSizing: Record<string, number> = {}) {
	const columns = definitions.map(({ id, width, pin, configured, resizable, system }) => ({
		id,
		getSize: () => (Object.hasOwn(columnSizing, id) ? (columnSizing[id] ?? width) : width),
		getIsPinned: () => pin ?? false,
		columnDef: { enableResizing: resizable, meta: { width: configured, isSystemColumn: system } },
	}))
	const start = columns.filter((column) => column.getIsPinned() === 'start')
	const center = columns.filter((column) => column.getIsPinned() === false)
	const end = columns.filter((column) => column.getIsPinned() === 'end')
	return {
		store: { state: { columnSizing } },
		getStartVisibleLeafColumns: () => start,
		getCenterVisibleLeafColumns: () => center,
		getEndVisibleLeafColumns: () => end,
	} as unknown as Parameters<typeof getColumnGeometry>[0]
}

function makeGeometry(definitions: Definition[], columnSizing: Record<string, number> = {}) {
	return getColumnGeometry(makeTable(definitions, columnSizing))
}

const startPin: Definition = { id: 'start', width: 80, pin: 'start' }
const endPin: Definition = { id: 'end', width: 60, pin: 'end' }
const centers = Array.from({ length: 20 }, (_, index) => ({ id: `c${String(index)}`, width: 100 }))

const trackIds = ({ tracks }: ReturnType<typeof getColumnWindow>) => tracks.map(({ id }) => id)

describe('column virtualization geometry', () => {
	it('accepts a headless table with only column layout features', () => {
		const table = createTable({
			features: tableFeatures({ columnPinningFeature, columnSizingFeature, columnVisibilityFeature }),
			data: [{ value: 1 }],
			columns: [{ accessorKey: 'value', width: 120, pinning: 'start' }],
		})
		const geometry = getColumnGeometry(table)
		expect(geometry.startWidth).toBe(120)
		expect(geometry.byId.get('value')?.column).toBe(table.getColumn('value'))
	})

	it('keeps floors, offsets and visual indices consistent with the CSS sizing rules', () => {
		const geometry = makeGeometry(
			[
				endPin,
				{ id: 'min', width: 150, configured: { min: 85 } },
				{ id: 'fixed', width: 55, configured: { default: 55, min: 20 } },
				{ id: 'resized', width: 150, configured: { min: 100 } },
				{ id: 'flexible', width: 150 },
				{ id: 'disabled', width: 150, configured: { min: 60 }, resizable: false },
				{ id: 'system', width: 34, configured: { min: 20 }, system: true },
				startPin,
			],
			{ resized: 120 },
		)
		expect(geometry.columns.map(({ id, width, offset, index }) => [id, width, offset, index])).toEqual([
			['start', 80, 0, 0],
			['min', 85, 80, 1],
			['fixed', 55, 165, 2],
			['resized', 120, 220, 3],
			['flexible', 150, 340, 4],
			['disabled', 150, 490, 5],
			['system', 34, 640, 6],
			['end', 60, 674, 7],
		])
		expect(geometry.totalWidth).toBe(734)
		expect(geometry.byId.get('resized')).toBe(geometry.center[2])
	})

	it('reuses track identity until sizing or the visible pin groups change', () => {
		const table = makeTable([startPin, ...centers, endPin])
		const previous = getColumnGeometry(table)
		expect(getColumnGeometry(table)).toBe(previous)
		Object.assign(table.store.state, { columnSizing: { c0: 110 } })
		const resized = getColumnGeometry(table)
		expect(resized).not.toBe(previous)
		expect(getColumnGeometry(table)).toBe(resized)
		const center = table.getCenterVisibleLeafColumns()
		vi.spyOn(table, 'getCenterVisibleLeafColumns').mockReturnValue(center.slice(1).reverse())
		expect(getColumnGeometry(table).byId.get('c19')?.index).toBe(1)
		expect(getColumnGeometry(table).byId.has('c0')).toBe(false)
	})

	it('intersects half-open intervals after subtracting pins and overscans center tracks only', () => {
		const geometry = makeGeometry([startPin, ...centers, endPin])
		expect(geometry.totalWidth).toBe(2140)
		expect(trackIds(getColumnWindow(geometry, 400, 540, 0))).toEqual(['start', 'c4', 'c5', 'c6', 'c7', 'end'])
		expect(trackIds(getColumnWindow(geometry, 400, 540, 3))).toEqual([
			'start',
			...centers.slice(1, 11).map(({ id }) => id),
			'end',
		])
		expect(trackIds(getColumnWindow(geometry, 400.25, 540, 0))).toEqual(['start', 'c4', 'c5', 'c6', 'c7', 'c8', 'end'])
		expect(trackIds(getColumnWindow(geometry, 2000, 540, 0))).toEqual(['start', 'c16', 'c17', 'c18', 'c19', 'end'])
		expect(trackIds(getColumnWindow(geometry, -100, 540, 0))).toEqual(['start', 'c0', 'c1', 'c2', 'c3', 'end'])
	})

	it('holds disjoint active tracks once and returns every adaptive track on fit', () => {
		const geometry = makeGeometry([startPin, ...centers, endPin])
		const window = getColumnWindow(geometry, 400, 540, 1, ['c17', 'c1', 'c17', 'c4', 'end'])
		expect(trackIds(window)).toEqual(['start', 'c1', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c17', 'end'])
		expect(window.byId.get('c17')?.index).toBe(18)
		const fit = getColumnWindow(geometry, 400, 2140, 0, ['c17'])
		expect(fit.fits).toBe(true)
		expect(fit.tracks).toBe(geometry.columns)
	})

	it('projects group spans across pinned tracks and disjoint mounted center tracks', () => {
		const geometry = makeGeometry([startPin, ...centers.slice(0, 6), endPin, { ...endPin, id: 'outside-end' }])
		const header = { colSpan: geometry.columns.length }
		const index = columnWindowing.indexHeaderColumns([header])
		const window = getColumnWindow(geometry, 300, 350, 0, ['c0'])
		const fragments = columnWindowing.placeHeaderTracks(index, window.tracks)
		expect(
			fragments.map(({ placement, pinEdge, header: fragmentHeader }) => [
				placement,
				pinEdge.id,
				fragmentHeader === header,
			]),
		).toEqual([
			[{ start: 0, span: 1, mountedCount: 1 }, 'start', true],
			[{ start: 1, span: 5, mountedCount: 3 }, 'c0', true],
			[{ start: 7, span: 2, mountedCount: 2 }, 'outside-end', true],
		])
	})

	it('moves logical positions across group spans, RTL and the full window bounds', () => {
		const start = { rowIndex: 4, columnIndex: 2, columnSpan: 3, rowCount: 20, columnCount: 10, all: false, rtl: false }
		const move = columnWindowing.moveCellIndex
		expect(move({ ...start, key: 'ArrowRight' })).toEqual({ rowIndex: 4, columnIndex: 5 })
		expect(move({ ...start, key: 'ArrowRight', rtl: true })).toEqual({ rowIndex: 4, columnIndex: 1 })
		expect(move({ ...start, key: 'PageUp' })).toEqual({ rowIndex: 0, columnIndex: 2 })
		expect(move({ ...start, key: 'End', all: true })).toEqual({ rowIndex: 19, columnIndex: 9 })
		expect(move({ ...start, key: 'Escape' })).toBeUndefined()
	})

	it('seeds a bounded set without layout and handles empty or fully covered viewports', () => {
		const geometry = makeGeometry([startPin, ...centers, endPin])
		expect(trackIds(getColumnWindow(geometry, 100, 0, 0))).toEqual(['start', 'c0', 'end'])
		expect(trackIds(getColumnWindow(geometry, 0, 100, 3))).toEqual(['start', 'end'])
		expect(trackIds(getColumnWindow(makeGeometry([startPin, endPin]), 0, 100, 3))).toEqual(['start', 'end'])
		expect(trackIds(getColumnWindow(makeGeometry([]), 0, 0, 0))).toEqual([])
		expect(trackIds(getColumnWindow(makeGeometry([{ id: 'wide', width: 3000 }]), 1800, 600, 0))).toEqual(['wide'])
	})

	it('matches a seeded linear reference on mixed fractional widths', () => {
		let randomState = 24173
		const nextNumber = (max: number) => {
			randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0
			return randomState % max
		}
		const definitions = Array.from({ length: 242 }, (_, index): Definition => ({
			id: String(index),
			width: 10 + nextNumber(987) / 8,
			...(index === 0 ? { pin: 'start' } : index === 241 ? { pin: 'end' } : {}),
		}))
		const first = definitions[0]?.width ?? 0
		const last = definitions.at(-1)?.width ?? 0
		const total = definitions.reduce((sum, definition) => sum + definition.width, 0)
		const geometry = makeGeometry(definitions)
		for (let run = 0; run < 150; run++) {
			const viewport = 180 + nextNumber(800)
			const requested = nextNumber(Math.ceil(total) * 8) / 8
			const offset = Math.min(requested, total - viewport)
			const trailing = offset + viewport - first - last
			let running = 0
			const expected = definitions.slice(1, -1).filter(({ width }) => {
				const from = running
				running += width
				return offset < trailing && offset < running && from < trailing
			})
			const window = getColumnWindow(geometry, requested, viewport, 0)
			expect(trackIds(window)).toEqual(['0', ...expected.map(({ id }) => id), '241'])
			expect(new Set(trackIds(window)).size).toBe(window.tracks.length)
			let edge = 0
			let widthIncludingGaps = 0
			for (const track of window.tracks) {
				expect(track.offset).toBeGreaterThanOrEqual(edge)
				widthIncludingGaps += track.offset - edge + track.width
				edge = track.offset + track.width
			}
			expect(widthIncludingGaps).toBe(total)
		}
	})

	it('preserves the first intersecting ID and displacement when preceding widths or order change', () => {
		const geometry = makeGeometry([startPin, ...centers, endPin])
		const anchor = captureColumnAnchor(geometry, 412, 540)
		const narrower = makeGeometry([startPin, ...centers.slice(1), endPin])
		expect(restoreColumnAnchor(anchor, narrower, 540)).toBe(312)
		const reordered = makeGeometry([
			startPin,
			...centers.slice(5, 10),
			...centers.slice(0, 5),
			...centers.slice(10),
			endPin,
		])
		expect(restoreColumnAnchor(anchor, reordered, 540)).toBe(912)
		const smallerTarget = makeGeometry([
			startPin,
			...centers.map((column) => (column.id === 'c4' ? { ...column, width: 8 } : column)),
			endPin,
		])
		expect(restoreColumnAnchor(anchor, smallerTarget, 540)).toBe(408)
	})

	it('chooses the next surviving neighbor if the anchor is removed or pinned and clamps to fit', () => {
		const geometry = makeGeometry([startPin, ...centers, endPin])
		const anchor = captureColumnAnchor(geometry, 412, 540)
		const removed = makeGeometry([startPin, ...centers.filter((column) => column.id !== 'c4'), endPin])
		expect(restoreColumnAnchor(anchor, removed, 540)).toBe(412)
		const newlyPinned = makeGeometry([
			startPin,
			...centers.map((column) => (column.id === 'c4' ? { ...column, pin: 'start' } : column)),
			endPin,
		])
		expect(restoreColumnAnchor(anchor, newlyPinned, 540)).toBe(412)
		expect(restoreColumnAnchor(anchor, removed, 2140)).toBe(0)
	})
})
