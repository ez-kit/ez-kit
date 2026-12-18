import { columnWindowing } from '@ez-kit/data-grid-core'
import { createContext, useContext, useMemo, useRef, useState } from 'react'

import {
	captureColumnAnchor,
	getColumnRange,
	logicalScrollLeft,
	materializeColumnWindow,
	restoreColumnAnchor,
	setLogicalScrollLeft,
} from '../utils/column-window'
import { getCommonPinStyles } from '../utils/pin-styles'
import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

import type { ErasedRow, GridFeatures } from '../types'
import type { ColumnGeometry, ColumnRange, ColumnTrack, ColumnWindow } from '../utils/column-window'
import type { ColumnPinSide, GridDirection } from '@ez-kit/data-grid-core'
import type { Header } from '@tanstack/table-core'
import type { CSSProperties } from 'react'

const ColumnWindowContext = createContext<ColumnWindow<ErasedRow> | null>(null)

export const ColumnWindowProvider = ColumnWindowContext.Provider

const ColumnGeometryContext = createContext<ColumnGeometry<ErasedRow> | null>(null)
export const ColumnGeometryProvider = ColumnGeometryContext.Provider

export function useColumnWindow<TRow extends object = ErasedRow>(): ColumnWindow<TRow> | null {
	return useContext(ColumnWindowContext) as unknown as ColumnWindow<TRow> | null
}

type ColumnViewport<TRow extends object> = {
	element: HTMLElement
	geometry: ColumnGeometry<TRow>
	direction: GridDirection
	offset: number
	width: number
	overscan: number
	range: ColumnRange
}

/** The scrollport already needs a listener for its sticky pin shadows. Use that
 * same listener and observer to publish horizontal membership when enabled. */
export function useScrollColumnWindow<TRow extends object>(
	element: HTMLElement | null,
	wrapperRef: { current: HTMLElement | null },
	geometry: ColumnGeometry<TRow> | null,
	direction: GridDirection,
	overscan: number,
	heldColumnIds: readonly string[],
	gridTemplateColumns: string,
): ColumnWindow<TRow> | null {
	const sample = useRef<ColumnViewport<TRow> | null>(null)
	const [measured, setMeasured] = useState<ColumnViewport<TRow> | null>(null)

	useSafeLayoutEffect(() => {
		if (!element || !geometry) sample.current = null
		if (!element) return

		const old = sample.current
		if (
			geometry &&
			old?.element === element &&
			old.width > 0 &&
			(old.geometry !== geometry || old.direction !== direction)
		) {
			const anchor = captureColumnAnchor(old.geometry, old.offset, old.width)
			if (anchor) setLogicalScrollLeft(element, direction, restoreColumnAnchor(anchor, geometry, element.clientWidth))
		}

		const update = () => {
			const offset = logicalScrollLeft(element, direction)
			const width = element.clientWidth
			const max = element.scrollWidth - width
			const wrapper = wrapperRef.current
			wrapper?.style.setProperty('--dg-pin-start-shadow', offset > 0 ? '1' : '0')
			wrapper?.style.setProperty('--dg-pin-end-shadow', max > 1 && offset < max - 1 ? '1' : '0')

			if (!geometry) return
			const last = sample.current
			const sameLayout =
				last?.element === element &&
				last.geometry === geometry &&
				last.direction === direction &&
				last.overscan === overscan
			if (sameLayout && last.offset === offset && last.width === width) return

			const range = getColumnRange(geometry, offset, width, overscan)
			const next = { element, geometry, direction, offset, width, overscan, range }
			sample.current = next
			if (
				sameLayout &&
				last.range.start === range.start &&
				last.range.end === range.end &&
				last.range.fits === range.fits
			)
				return
			setMeasured(next)
		}

		update()
		element.addEventListener('scroll', update, { passive: true })
		const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update)
		observer?.observe(element)
		return () => {
			element.removeEventListener('scroll', update)
			observer?.disconnect()
		}
	}, [direction, element, geometry, gridTemplateColumns, overscan, wrapperRef])

	const normal = useMemo(() => {
		if (!geometry) return null
		const range = measured?.geometry === geometry ? measured.range : getColumnRange(geometry, 0, 0, overscan)
		return materializeColumnWindow(geometry, range)
	}, [geometry, measured, overscan])

	return useMemo(() => {
		if (geometry && normal && heldColumnIds.some((id) => !normal.byId.has(id))) {
			return materializeColumnWindow(geometry, normal, heldColumnIds)
		}
		return normal
	}, [geometry, heldColumnIds, normal])
}

type ColumnPlacement = {
	start: number
	span: number
	mountedCount: number
}

export function columnTrackAttrs(start: number, span = 1) {
	return {
		'aria-colindex': start + 1,
		'data-column-track': 'true' as const,
		style: { '--dg-column-start': start + 1, '--dg-column-span': span } as CSSProperties,
	}
}

export function useColumnTrackAttrs(columnId: string): Partial<ReturnType<typeof columnTrackAttrs>> {
	const track = useContext(ColumnGeometryContext)?.byId.get(columnId)
	return track ? columnTrackAttrs(track.index, 1) : {}
}

type SkeletonTrack = {
	id: string
	props: ReturnType<typeof columnTrackAttrs> & {
		'data-pinned'?: ColumnPinSide
		pinned?: ColumnPinSide
	}
}

export function useSkeletonTracks(): readonly SkeletonTrack[] | undefined {
	const window = useColumnWindow()
	return useMemo(
		() =>
			window?.tracks.map(({ id, index, pin, column }) => {
				const props = columnTrackAttrs(index)
				return {
					id,
					props: {
						...props,
						...(pin ? { 'data-pinned': pin, pinned: pin } : {}),
						style: { ...getCommonPinStyles(column), ...props.style },
					},
				}
			}),
		[window],
	)
}

/** A collection fallback occupies one DOM cell spanning the entire CSS template. */
export function useFullColumnSpan(fullCount: number) {
	const window = useColumnWindow()
	return window && fullCount > 0
		? { ...columnTrackAttrs(0, fullCount), colSpan: Math.max(1, window.tracks.length) }
		: { colSpan: Math.max(1, fullCount) }
}

type HeaderLayout = {
	id: string
	key: string
	placement: ColumnPlacement
	pinEdge: ColumnTrack<ErasedRow>
}
const HeaderLayoutContext = createContext<HeaderLayout | null>(null)
export const HeaderLayoutProvider = HeaderLayoutContext.Provider

/** Render the mounted model fragments with keys stable across scrolls within a pin region. */
export function useWindowedHeaders<TRow extends object>(
	headers: readonly Header<GridFeatures, TRow>[],
): readonly { header: Header<GridFeatures, TRow>; layout: HeaderLayout | null }[] {
	const window = useColumnWindow()
	const enabled = window !== null
	const index = useMemo(() => (enabled ? columnWindowing.indexHeaderColumns(headers) : null), [enabled, headers])

	return useMemo(() => {
		if (!window || !index) return headers.map((header) => ({ header, layout: null }))
		return columnWindowing.placeHeaderTracks(index, window.tracks).map(({ header, placement, pinEdge }) => ({
			header,
			layout: {
				id: header.id,
				key: header.subHeaders.length > 0 && pinEdge.pin ? `${header.id}:${pinEdge.pin}` : header.id,
				placement,
				pinEdge,
			},
		}))
	}, [headers, index, window])
}

export function useHeaderTrackAttrs<TRow extends object>(
	header: Header<GridFeatures, TRow>,
): {
	attrs: Partial<ReturnType<typeof columnTrackAttrs>> & { colSpan: number; 'aria-colspan'?: number }
	pinned: ColumnPinSide | false | undefined
} {
	const layout = useContext(HeaderLayoutContext)
	const leaf = useColumnTrackAttrs(header.column.id)
	if (layout?.id !== header.id) return { attrs: { ...leaf, colSpan: header.colSpan }, pinned: undefined }
	const { start, span, mountedCount } = layout.placement
	const attrs = columnTrackAttrs(start, span)
	return {
		pinned: layout.pinEdge.pin,
		attrs: {
			...attrs,
			style: { ...attrs.style, ...getCommonPinStyles(layout.pinEdge.column) },
			colSpan: mountedCount,
			...(span > 1 ? { 'aria-colspan': span } : {}),
		},
	}
}
