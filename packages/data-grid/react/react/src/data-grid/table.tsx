import { useVirtualizer } from '@tanstack/react-virtual'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useGridComponents } from '../components-context'
import { DATA_GRID_DEFAULTS } from '../defaults'
import { getColumnLayoutCSS } from '../utils/column-size-vars'
import { getColumnGeometry } from '../utils/column-window'
import { projectDragOrder } from '../utils/project-drag-order'

import { AriaRowIndexProvider } from './aria-row-index'
import { hasPartialRowSet, resolveAriaRowCount } from './aria-state'
import { Body } from './body'
import { useComposingEditCell } from './cell-edit-session'
import { useActiveDraggingColumn } from './column-drag-active'
import { ColumnGeometryProvider, ColumnWindowProvider, useScrollColumnWindow } from './column-window-context'
import { Footer } from './footer'
import { useGridScrollPort } from './grid-scroll-port'
import { Header } from './header'
import { InfiniteProvider } from './infinite-context'
import { useGridKeyboardNavigation, useKeyboardNavigationEnabled } from './keyboard-navigation'
import { PinShadowOverlay } from './pin-shadow-overlay'
import { VirtualRefetchOverlay } from './refetch-overlay'
import { useRowDragProjection } from './row-drag-registry'
import { useDataGridTable, useDataGridState } from './table-context'
import { useVirtualFlowHeights, VirtualProvider } from './virtual-context'

import type { DataTable, ErasedRow, GridFeatures } from '../types'
import type { ColumnGeometry, ColumnWindow } from '../utils/column-window'
import type { RowVirtualizationConfig } from '@ez-kit/data-grid-core'
import type { CSSProperties, ReactNode } from 'react'

/**
 * The row list a non-virtualized table hands the virtualizer: empty, and the *same* empty array
 * every render, so `getItemKey`'s memo holds there too rather than recomputing for a virtualizer
 * that is disabled anyway.
 */
const NO_ROWS: readonly never[] = []

function resolveEstimateSize(estimateSize: RowVirtualizationConfig['estimateSize']): (index: number) => number {
	if (typeof estimateSize === 'function') return estimateSize
	const size = estimateSize ?? DATA_GRID_DEFAULTS.virtualization.row.estimateSize
	return () => size
}

/**
 * What a `<DataGrid.Table>` render function receives.
 *
 * `TRow` defaults to `any` so nothing has to name it. Write it once at the call site —
 * `<DataGrid.Table<Order>>` — and the render arguments are typed. See
 * {@link DataGridBodyRenderArgs} for why it is explicit rather than inferred.
 */
export type DataGridTableRenderArgs<TRow extends object = ErasedRow> = {
	table: DataTable<GridFeatures, TRow>
}

export type DataGridTableProps<TRow extends object = ErasedRow> = {
	/**
	 * Custom table content, rendered inside the kit's `<Table>` element and inside the
	 * scroll / pin-shadow wrapper, so sticky headers, pinning and virtualization plumbing
	 * still work.
	 *
	 * Omit it for the built-in `<DataGrid.Header /><DataGrid.Body />` pair. Supply it to
	 * reorder, wrap, or replace either half — e.g. to add a `<tfoot>`, which the built-in
	 * layout has no slot for.
	 *
	 * @example
	 * ```tsx
	 * <DataGrid.Table>
	 *   <DataGrid.Header />
	 *   <DataGrid.Body />
	 *   <MyFooter />
	 * </DataGrid.Table>
	 * ```
	 */
	children?: ReactNode | ((args: DataGridTableRenderArgs<TRow>) => ReactNode)
}

/**
 * Renders the full `<table>` with header and body.
 *
 * All layout, overflow, and positioning rules are emitted as `data-*` attributes
 * and consumed by the structural stylesheet shipped with this package
 * (`@ez-kit/data-grid-react/styles.css`). The only inline styles set here are
 * CSS custom properties (column widths, grid-template-columns).
 *
 * Pin shadows: a single absolutely-positioned overlay div sits outside the
 * scroll container. CSS vars `--dg-pin-start-shadow` / `--dg-pin-end-shadow`
 * on the wrapper drive their opacity.
 */

export function DataGridTable<TRow extends object = ErasedRow>({ children }: DataGridTableProps<TRow> = {}) {
	// The shell's two boxes are optional slots: a kit that registers neither gets these plain
	// divs, which is what both kits in this repo used until HeroUI needed its own scrollport.
	// A registered one must spread what it receives and land `ref` on the right element — see
	// `TableWrapperProps` / `TableScrollProps`.
	const { Table, TableWrapper: Wrapper = 'div', TableScroll: Scroll = 'div' } = useGridComponents().core
	const table = useDataGridTable<TRow>()
	// Function children may read mutable answers beyond the default shell model.
	useDataGridState((state) => (typeof children === 'function' ? state : null))

	const { sizeVars, gridTemplateColumns, columnGeometry, rows, querySignature, partialRowSet, ariaRowCount } =
		useDataGridState(
			(state) => ({
				...getColumnLayoutCSS(table),
				columnGeometry: table.grid.virtualization?.column ? getColumnGeometry(table) : null,
				rows: table.grid.virtualization?.row
					? table.options.enableRowPinning
						? table.getCenterRows()
						: table.getRowModel().rows
					: NO_ROWS,
				rowOrder: table.grid.virtualization?.row ? state.rowOrder : undefined,
				querySignature: JSON.stringify([
					state.sorting,
					state.columnFilters,
					state.globalFilter,
					state.pagination.pageSize,
				]),
				partialRowSet: hasPartialRowSet(table),
				ariaRowCount: hasPartialRowSet(table) ? resolveAriaRowCount(table) : undefined,
			}),
			{
				compare: (a, b) =>
					a.sizeVars === b.sizeVars &&
					a.gridTemplateColumns === b.gridTemplateColumns &&
					a.columnGeometry === b.columnGeometry &&
					a.rows === b.rows &&
					a.rowOrder === b.rowOrder &&
					a.querySignature === b.querySignature &&
					a.partialRowSet === b.partialRowSet &&
					a.ariaRowCount === b.ariaRowCount,
			},
		)

	const virtualizationConfig = table.grid.virtualization

	const isVirtualized = virtualizationConfig?.row !== undefined
	const isColumnVirtualized = virtualizationConfig?.column !== undefined
	const rowDynamic = virtualizationConfig?.row?.dynamic ?? DATA_GRID_DEFAULTS.virtualization.row.dynamic
	const {
		stickyHeader: isStickyHeader,
		footer: hasFooter,
		stickyFooter: isStickyFooter,
		maxHeight,
		classNames,
	} = table.grid.layout

	// One option, two custom properties: capped height for the normal scroll container,
	// definite height for the virtualized one (which cannot size itself from its content).
	// The stylesheet already reads both; until now neither had a way in from the API.
	const heightVars = (
		maxHeight !== undefined ? { '--dg-table-max-height': maxHeight, '--dg-virtual-height': maxHeight } : undefined
	) as CSSProperties | undefined

	// wrapperRef — outer div; CSS pin-shadow vars are written here so the overlay reads them
	const wrapperRef = useRef<HTMLDivElement>(null)
	const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(null)
	const getScrollElement = useCallback(() => scrollElement, [scrollElement])

	const activeColumn = useActiveDraggingColumn(table, isColumnVirtualized)
	const composingColumn = useComposingEditCell()?.columnId
	const heldColumnIds = useMemo(
		() => [activeColumn, composingColumn].filter((id): id is string => id != null),
		[activeColumn, composingColumn],
	)
	const columnWindow = useScrollColumnWindow(
		scrollElement,
		wrapperRef,
		columnGeometry,
		table.grid.direction,
		virtualizationConfig?.column?.overscan ?? DATA_GRID_DEFAULTS.virtualization.column.overscan,
		heldColumnIds,
		gridTemplateColumns,
	)

	const rowProjection = useRowDragProjection()
	const projectedRows = useMemo(
		() => (rowDynamic ? projectDragOrder(rows, (row) => row.id, rowProjection) : rows),
		[rowDynamic, rowProjection, rows],
	)

	/**
	 * Keyed by row id, not by window position, so a row keeps its identity across a reorder — the
	 * commit rewrites the order under the virtualizer, and a position key would hand the measured
	 * height and the element of one row to whichever row later took its slot.
	 *
	 * **The function's own identity has to hold across a render, too.** `useVirtualizer` calls
	 * `instance.setOptions(resolvedOptions)` during render, and `getItemKey` is one of the
	 * identity-compared dependencies of `virtual-core`'s `getMeasurementOptions` memo — whose body
	 * resets `pendingMeasuredCacheIndexes`, which `getMeasurements` derives its starting point from.
	 * A fresh closure per render therefore restarts the measurement loop at 0 every time and leaves
	 * the incremental path permanently dead: a full `count`-length recompute and allocation on every
	 * render of a grid whose point is tens of thousands of rows, once per auto-scroll frame while a
	 * row is being dragged.
	 *
	 * Memoised on the `rows` array rather than read through a ref written during render: TanStack
	 * memoises that array, so its identity holds across scroll frames and changes exactly when a
	 * commit rewrites the order — which is when a full recompute is what we want.
	 */
	const rowEstimate = virtualizationConfig?.row?.estimateSize
	// TanStack invalidates cached offsets on key-function identity. Regenerate it when
	// the estimate changes as well, so previously unmeasured slots use the new estimate.
	const rowSizing = useMemo(
		() => ({
			getItemKey: (index: number) => projectedRows[index]?.id ?? index,
			estimateSize: resolveEstimateSize(rowEstimate),
		}),
		[projectedRows, rowEstimate],
	)
	const { scrollMargin: flowMargin, report } = useVirtualFlowHeights()
	const rowScrollMargin = isVirtualized ? flowMargin : 0

	// eslint-disable-next-line react-hooks/incompatible-library
	const rowVirtualizer = useVirtualizer({
		count: isVirtualized ? rows.length : 0,
		getScrollElement,
		...rowSizing,
		overscan: virtualizationConfig?.row?.overscan ?? DATA_GRID_DEFAULTS.virtualization.row.overscan,
		scrollMargin: rowScrollMargin,
		enabled: isVirtualized,
	})

	useGridScrollPort({ element: scrollElement, table, rowVirtualizer: isVirtualized ? rowVirtualizer : null })

	const infiniteEnabled = table.grid.pagination.infinite !== undefined

	// Reset on query change: when sorting / column filters / global search / page size
	// change in infinite mode, clear any error, re-arm detection (handled by the loader
	// re-mounting at the top) and scroll back to top so the observer doesn't immediately
	// refire at the stale bottom. The consumer drops accumulated rows in its own onChange.
	const prevQuerySignature = useRef<string | null>(null)
	useEffect(() => {
		if (!infiniteEnabled) return
		if (prevQuerySignature.current === null) {
			prevQuerySignature.current = querySignature
			return
		}
		if (prevQuerySignature.current === querySignature) return
		prevQuerySignature.current = querySignature
		table.setInfiniteStatus({ error: null })
		const scrollEl = getScrollElement()
		if (scrollEl) scrollEl.scrollTop = 0
	}, [querySignature, infiniteEnabled, getScrollElement, table])

	/**
	 * The focus model, wired here because this is where the refs are: `TableProps` carries no
	 * `RefAttributes`, so the `<table>` itself cannot be held — the wrapper can, and every query
	 * the model makes is scoped to it anyway.
	 */
	/**
	 * The grid's state as the accessibility tree reads it — see `aria-state.ts` for why all of
	 * it is written here rather than in each kit.
	 *
	 * `aria-busy` costs this component a subscription it did not have, so a refetch now
	 * re-renders the table element (and with it `Header` / `Body` / `Footer`) twice per request.
	 * That is the price of announcing "busy" at all: the attribute belongs on the table, and
	 * nothing below it can put it there.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice; see the FEATURE GUARDS note in types.ts
	const isBusy = useDataGridState((s) => (s.loading?.isPending ?? false) || (s.loading?.isFetching ?? false))
	// Only a grid that owns its own `role="grid"` writes this: on a `role="table"` element
	// `aria-multiselectable` is not an allowed attribute, and the kits that bring their own focus
	// manager bring their own role with it. See `keyboard-navigation/context.tsx`.
	const ownsGridRole = useKeyboardNavigationEnabled()
	const isMultiSelectable =
		ownsGridRole && table.options.enableRowSelection === true && table.options.enableMultiRowSelection !== false

	const navigationProps = useGridKeyboardNavigation({
		enabled: ownsGridRole,
		table,
		isWindowed: isVirtualized || isColumnVirtualized,
		rootRef: wrapperRef,
		scrollElement,
		direction: table.grid.direction,
	})

	// Both scroll modes expose the same sticky section flags.
	const stickyAttrs = {
		...(isStickyHeader ? { 'data-sticky-header': 'true' } : {}),
		...(isStickyFooter ? { 'data-sticky-footer': 'true' } : {}),
	}

	const defaultContent = useMemo(
		() => (
			<>
				<Header />
				<Body />
				{hasFooter ? <Footer /> : null}
			</>
		),
		[hasFooter],
	)

	const columnStyle = useMemo(
		() => ({ ...sizeVars, '--grid-template-columns': gridTemplateColumns }) as CSSProperties,
		[sizeVars, gridTemplateColumns],
	)

	const tableEl = (
		<AriaRowIndexProvider
			table={table}
			enabled={partialRowSet}
		>
			<Table
				data-slot='table'
				{...navigationProps}
				// `grid.label` is documented as "accessible name of the table element", so
				// it is written here rather than left to each kit: the heroui adapter sets the same
				// string on React Aria's grid (and keeps doing so), while shadcn renders the bare
				// `<table>`, which had no name at all until this line.
				aria-label={table.grid.messages.grid.label}
				{...(isBusy ? { 'aria-busy': true } : {})}
				{...(isMultiSelectable ? { 'aria-multiselectable': true } : {})}
				// Written only when the DOM holds less than the whole row set, which is the case
				// `aria-rowcount` exists for: a paginated, virtualized or infinite grid otherwise
				// reads to a screen reader as a table of exactly the rows it can see.
				{...(partialRowSet ? { 'aria-rowcount': ariaRowCount } : {})}
				{...(isVirtualized ? { 'data-virtualized': 'true' } : {})}
				{...(columnGeometry
					? { 'aria-colcount': columnGeometry.columns.length || undefined, 'data-column-virtualized': 'true' }
					: {})}
				style={columnStyle}
			>
				{children === undefined ? defaultContent : typeof children === 'function' ? children({ table }) : children}
			</Table>
		</AriaRowIndexProvider>
	)

	const virtualAttrs = isVirtualized ? { 'data-virtualized': 'true' as const } : {}

	return (
		<InfiniteProvider getScrollElement={getScrollElement}>
			<VirtualProvider
				rowVirtualizer={isVirtualized ? rowVirtualizer : null}
				rowDynamic={rowDynamic}
				rowScrollMargin={rowScrollMargin}
				reportFlow={isVirtualized ? report : null}
			>
				<ColumnGeometryProvider value={columnGeometry as unknown as ColumnGeometry<ErasedRow> | null}>
					<ColumnWindowProvider value={columnWindow as unknown as ColumnWindow<ErasedRow> | null}>
						<Wrapper
							ref={wrapperRef}
							data-slot='table-wrapper'
							{...virtualAttrs}
							className={classNames?.wrapper}
							style={heightVars}
						>
							<Scroll
								ref={setScrollElement}
								data-slot='table-scroll'
								data-scrollport='x y'
								data-row-dynamic={rowDynamic ? 'true' : undefined}
								{...virtualAttrs}
								className={classNames?.scroll}
								{...stickyAttrs}
							>
								{tableEl}
							</Scroll>
							<PinShadowOverlay />
							{isVirtualized || isColumnVirtualized ? <VirtualRefetchOverlay /> : null}
						</Wrapper>
					</ColumnWindowProvider>
				</ColumnGeometryProvider>
			</VirtualProvider>
		</InfiniteProvider>
	)
}
