import { rowOrderModel } from '@ez-kit/data-grid-core'
import { useEffect, useMemo } from 'react'

import { useGridComponents } from '../components-context'
import { DATA_GRID_DEFAULTS } from '../defaults'
import { LoadMoreTrigger } from '../types'
import { mergeRefs } from '../utils/merge-refs'
import { projectDragOrder } from '../utils/project-drag-order'
import { shallow } from '../utils/shallow-equal'
import { resolveVirtualWindowPads } from '../utils/virtual-window-pads'

import { useComposingEditCell } from './cell-edit-session'
import { useDynamicRowMeasurements } from './dynamic-row-measurements'
import { LoadMoreTableRow } from './load-more-footer'
import { DataGridRow } from './row'
import { useActiveDraggingRow, usePublishRenderedRows, useRowDragProjection } from './row-drag-registry'
import { RowScope } from './row-scope'
import { useDataGridTable, useDataGridState, useRenderCallbackState } from './table-context'
import { useInfiniteScroll } from './use-infinite-scroll'
import { usePinnedRowOffsets } from './use-pinned-row-offsets'
import { useVirtualContext } from './virtual-context'

import type { DataGridBodyProps } from './body'
import type { DynamicRowMeasurements } from './dynamic-row-measurements'
import type { PinSide } from './use-pinned-row-offsets'
import type { ErasedRow, GridFeatures } from '../types'
import type { Row } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * Virtualized tbody — renders only the rows currently in the viewport.
 *
 * The tbody emits `data-slot="tbody" data-virtualized="true"` and three
 * runtime-computed inline styles: a `minHeight` (the virtualizer's total size,
 * which is what reserves the scroll range) and the `paddingTop` /
 * `paddingBottom` that place the window's band inside it. The two compose
 * rather than add up because of `box-sizing: border-box`, which both kits load
 * with Tailwind's preflight. The `display: grid` / `position: relative` shape
 * comes from the structural stylesheet shipped with this package.
 *
 * A floor rather than a fixed `height`, because the loader row below can make
 * the band's content exceed the reservation. Without a loader the box usually
 * lands on `minHeight`, since the pads are exact — but not always: when a
 * window's `end` overshoots `totalSize`, `resolveVirtualWindowPads` clamps the
 * bottom pad at zero, so the pads plus the band sum to more than the floor and
 * the box grows past it. Harmless precisely because the reservation is a floor
 * and not a fixed height. Fixed, the loader could only *overflow* the tbody —
 * which the shadcn kit happens to tolerate (the overflow reaches the scrollport's
 * scrollable range) and the heroui kit does not: its own `<table>` is
 * `overflow: clip`, so the whole loader was clipped away and unreachable, at the
 * bottom of the scroll. Measured in both kits. A floor keeps the reservation
 * without asking any kit not to clip.
 *
 * The window's rows are in flow, offset by the tbody's `paddingTop` /
 * `paddingBottom` rather than by a per-row transform — see
 * `resolveVirtualWindowPads`'s docblock for why: it is what lets the drag
 * library displace a row's neighbours. Fixed rows use the virtual estimate as their height.
 * Dynamic rows measure their root and expanded panel in flow, and publish the sum to the same
 * virtualizer that owns the pads.
 *
 * Pinned rows (top / bottom) use the same data-attr + `--dg-row-pin-offset`
 * pattern as the non-virtual Body.
 *
 * Infinite scroll: detection here is virtualizer-index based (the last rendered
 * index nearing the row count), and the loader row is in flow after the band,
 * carrying the bottom pad as its own `marginTop` — see `bottomPad` below for
 * why the pad cannot stay on the container once a row follows the band.
 */
export function VirtualBody<TRow extends object = ErasedRow>({
	renderRow,
	creating,
}: {
	renderRow?: DataGridBodyProps<TRow>['children']
	creating?: ReactNode
} = {}) {
	const table = useDataGridTable<TRow>()
	useRenderCallbackState(renderRow !== undefined)
	const { Tbody } = useGridComponents().core
	const { rowVirtualizer, rowDynamic, rowScrollMargin, virtualItems = [] } = useVirtualContext()
	const controller = useInfiniteScroll()
	// Subscribe to infinite slice so the loader row re-renders on status change.
	useDataGridState((s) => s.infinite)
	// Re-renders this body when a row drag starts or ends, which is what lets it keep the dragged row
	// mounted after the window has scrolled past it.
	const activeRowId = useActiveDraggingRow()
	const composingRowId = useComposingEditCell()?.rowId
	// And when the drag displaces that row: see `projectedRows` below.
	const projection = useRowDragProjection()

	const lastIndex = virtualItems.length > 0 ? (virtualItems[virtualItems.length - 1]?.index ?? -1) : -1

	const hasPinning = Boolean(table.options.enableRowPinning)
	const topRows = useDataGridState(() => (hasPinning ? table.getTopRows() : []), { compare: shallow })
	// The row-order write can reach this selector before the React owner projects the next model.
	const [centerRows] = useDataGridState(
		(state) => [hasPinning ? table.getCenterRows() : table.getRowModel().rows, state.rowOrder] as const,
		{ compare: shallow },
	)
	const bottomRows = useDataGridState(() => (hasPinning ? table.getBottomRows() : []), { compare: shallow })

	const { enabled, trigger, hasNextPage, isFetching, loadMore } = controller
	const thresholdRows = controller.threshold.rows ?? DATA_GRID_DEFAULTS.pagination.threshold.rows
	const rowCount = centerRows.length

	// Index-based detection: load when the last rendered row nears the end.
	// Skip while a fetch is in flight so we don't re-invoke the guarded no-op on
	// every scroll frame; the effect re-runs once `isFetching` clears.
	useEffect(() => {
		if (!enabled || trigger !== LoadMoreTrigger.Auto || !hasNextPage || isFetching) return
		if (lastIndex < 0) return
		if (lastIndex >= rowCount - thresholdRows) {
			loadMore('forward')
		}
	}, [enabled, trigger, hasNextPage, isFetching, lastIndex, rowCount, thresholdRows, loadMore])

	/*
	 * The centre rows **in the arrangement the drag is showing**: the model, with the row being dragged
	 * moved to where the drag library has displaced it. Outside a gesture there is no projection and
	 * this is `centerRows` itself.
	 *
	 * This is what keeps displacement alive once the window has turned over under a drag. The library
	 * moves the held row's element and rewrites the group's indices on every displacement, while this
	 * body re-renders on every frame of the drag's auto-scroll — and rendered in model order, it put the
	 * held row back at its old slot. The library's index for that row and the one published here then
	 * disagreed, the group had a gap and a duplicate, and `OptimisticSortingPlugin` bails on every hover
	 * after that: the neighbours stopped moving for the rest of the gesture. Rendering the projection
	 * makes the two one order, so the published indices are the library's and the space stays dense.
	 * `DndProviderProps.onDisplace` has the measurement.
	 *
	 * The virtualizer uses the same keyed order for dynamic heights, so each slot takes the
	 * height of its projected row. Memoize the projection across scroll frames.
	 */
	const projectedRows = useMemo(
		() => projectDragOrder(centerRows, (row) => row.id, projection),
		[centerRows, projection],
	)

	const rowIndexes = rowDynamic ? rowOrderModel.getRowIndexMap(projectedRows) : null
	const layout = useDataGridState(
		(state) => (rowDynamic ? [state.columnSizing, state.columnVisibility, state.columnPinning, state.grouping] : null),
		{ compare: shallow },
	)
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice.
	const editId = useDataGridState((state) => (rowDynamic ? (state.editing?.rowId ?? null) : null))
	const expanded = useDataGridState((state) => (rowDynamic ? state.expanded : undefined))
	const dynamic = useDynamicRowMeasurements({
		virtualizer: rowDynamic ? rowVirtualizer : null,
		indexes: rowIndexes,
		editing: editId,
		expanded,
		data: table.options.data,
		columns: table.options.columns,
		layout,
	})

	const registerTopRow = usePinnedRowOffsets(
		'top',
		topRows.map((row) => row.id),
		dynamic?.subscribe,
	)
	const registerBottomRow = usePinnedRowOffsets(
		'bottom',
		bottomRows.map((row) => row.id),
		dynamic?.subscribe,
	)

	// Retain the mounted sortable or composing input without changing the in-flow window's pads.
	const centerEntries = rowOrderModel.getVirtualRowEntries(
		projectedRows,
		virtualItems,
		rowVirtualizer?.measurementsCache,
		[activeRowId, composingRowId],
		rowIndexes,
	)

	/*
	 * What this body renders, in DOM order, for the two readers that need to agree on it: a row
	 * computing its own drag index, and the provider resolving where a drop landed. The held row is in
	 * it by construction — it is built as "window plus the held row" rather than appended — so the
	 * space keeps its density the moment the row leaves the window.
	 */
	usePublishRenderedRows(
		rowVirtualizer
			? [
					...topRows.map((row) => row.id),
					...centerEntries.map((entry) => entry.row.id),
					...bottomRows.map((row) => row.id),
				]
			: null,
	)

	if (!rowVirtualizer) return null

	const totalSize = rowVirtualizer.getTotalSize()
	const showLoadMore = enabled && (hasNextPage || controller.isFetching || controller.error != null)
	/*
	 * Computed from the **window**, never from `centerEntries`: that list also carries the row being
	 * dragged once the window has scrolled past it, at its model index — so a held row near the top
	 * of a list becomes `centerEntries[0]` and its `start` of 0 silences `paddingTop` for the rest of
	 * the gesture. Measured: the band stopped being offset at all and the tbody shrank by one row's
	 * height per auto-scroll frame. That row is placed out of flow instead, and says so with
	 * `data-virtual='row-held'` — see where `centerEntries` is rendered below.
	 */
	const firstWindowItem = virtualItems[0]
	const lastWindowItem = virtualItems[virtualItems.length - 1]
	const pads = resolveVirtualWindowPads(
		firstWindowItem && lastWindowItem
			? { start: firstWindowItem.start - rowScrollMargin, end: lastWindowItem.end - rowScrollMargin }
			: undefined,
		totalSize,
	)
	/*
	 * The bottom pad is reserved exactly once, by whatever is last in this tbody's flow: its own
	 * `paddingBottom` with no loader, the loader's `marginTop` with one.
	 *
	 * It cannot be both, and it cannot stay on the container when a loader follows the band, because
	 * `padding-bottom` is laid out *after* every child — so it separates the band from the tbody's
	 * bottom edge and never from a row below it. Left there, the loader renders at the window's own
	 * bottom edge: a "Load more" control floating mid-list, with the whole unscrolled remainder of the
	 * range reserved beneath it. On the margin it sits at `totalSize`, where the last row ends, which
	 * is where the old `translateY(totalSize)` put it from a padding-box origin.
	 *
	 * **The margin is collapse-safe, and that is checked rather than assumed.** It does collapse in
	 * the shadcn kit: that kit's vendored `components/ui/table.tsx` sets an inline
	 * `display: 'block'` on `<tbody>`, so the structural stylesheet's `grid` never applies there and
	 * the body is a block container, where adjacent vertical margins collapse. It is lossless
	 * anyway, because collapsing takes the **max** of the two margins rather than their sum, and the
	 * other margin is always zero: nothing in either kit's stylesheet or in this package's
	 * `global.css` gives `[data-slot='tr']` a `margin`, so whatever precedes the loader — the
	 * window's last row, or a pinned-bottom row — contributes nothing for `max()` to lose. The
	 * negative case `max()` would mishandle cannot arise either: `resolveVirtualWindowPads` clamps
	 * both pads with `Math.max(…, 0)`. And the margin cannot escape the tbody instead of spacing
	 * inside it — that needs the loader to be the parent's first in-flow child with no
	 * `padding-top` above it, and an empty window (the only state with no rows before the loader)
	 * returns `NO_PADS`, so `bottomPad` is `0px` then. Only the implication is claimed: `0px` also
	 * arises whenever the window's last row ends at `totalSize`, which is the ordinary state at the
	 * end of the list and has rows before the loader, so it is not the escaping case either way.
	 *
	 * **The dependency is that `[data-slot='tr']` has no vertical margin.** A `margin-bottom` added
	 * to a virtual row, a pinned-bottom row or the loader's neighbour breaks this: in shadcn's block
	 * flow the larger of the two wins and the band's reservation is short by the difference, while
	 * in heroui's grid body the two sum instead — the two kits would disagree. Place such spacing
	 * with padding, or re-measure both kits.
	 *
	 * Nothing reserves the loader's own height, which is the point: it grows the tbody past the
	 * `minHeight` floor and so extends the scrollport's scrollable range by exactly what it needs —
	 * a two-line error message included. That is what retired `LOAD_MORE_ALLOWANCE_PX`, the fixed
	 * 56px this used to budget for it, and measuring the three states is what showed the allowance
	 * was both too small (the error state wants 68px in shadcn, 81px in heroui) and unnecessary.
	 */
	const bottomPad = `${String(pads.after)}px`

	function render(row: Row<GridFeatures, TRow>) {
		return renderRow ? renderRow({ table, row }) : <DataGridRow row={row} />
	}

	const pinnedRow = (row: Row<GridFeatures, TRow>, index: number, pinned: PinSide) => (
		<VirtualRow
			key={row.id}
			row={row}
			pinned={pinned}
			pinnedRef={pinned === 'top' ? registerTopRow(index) : registerBottomRow(index)}
			dynamic={dynamic}
		>
			{render(row)}
		</VirtualRow>
	)
	const dataRows = [
		...topRows.map((row, index) => pinnedRow(row, index, 'top')),
		...centerEntries.map((entry) => (
			<VirtualRow
				key={entry.row.id}
				row={entry.row}
				held={entry.isHeldOutOfWindow}
				start={entry.start - rowScrollMargin}
				size={entry.size}
				dynamic={dynamic}
			>
				{render(entry.row)}
			</VirtualRow>
		)),
		...bottomRows.map((row, index) => pinnedRow(row, index, 'bottom')),
	]
	return (
		<Tbody
			data-slot='tbody'
			data-virtualized='true'
			style={{
				minHeight: `${String(totalSize)}px`,
				paddingTop: `${String(pads.before)}px`,
				paddingBottom: showLoadMore ? '0px' : bottomPad,
			}}
		>
			{creating}
			{dataRows}

			{showLoadMore && (
				<LoadMoreTableRow
					controller={controller}
					marginTop={bottomPad}
				/>
			)}
		</Tbody>
	)
}

function VirtualRow<TRow extends object>({
	row,
	held = false,
	start = 0,
	size,
	pinned,
	pinnedRef,
	dynamic,
	children,
}: {
	row: Row<GridFeatures, TRow>
	held?: boolean
	start?: number
	size?: number
	pinned?: PinSide
	pinnedRef?: (node: HTMLTableRowElement | null) => void
	dynamic: DynamicRowMeasurements | null
	children: ReactNode
}) {
	const measurementRef = useMemo(() => dynamic?.ref(row.id, 'row'), [dynamic, row.id])
	const rowRef = useMemo(
		() => (pinnedRef ? mergeRefs(pinnedRef, measurementRef) : measurementRef),
		[pinnedRef, measurementRef],
	)
	const panelRef = useMemo(() => dynamic?.ref(row.id, 'panel'), [dynamic, row.id])
	return (
		<RowScope
			row={row}
			rowRootProps={{
				'data-virtual': pinned ? undefined : held ? 'row-held' : 'row',
				'data-pinned': pinned,
				...(rowRef ? { ref: rowRef } : {}),
				style: {
					...(held ? { transform: `translateY(${String(start)}px)` } : {}),
					...(dynamic === null && size !== undefined ? { height: `${String(size)}px` } : {}),
				},
			}}
			expandedRowRef={panelRef}
			showExpandedPanel
		>
			{children}
		</RowScope>
	)
}
