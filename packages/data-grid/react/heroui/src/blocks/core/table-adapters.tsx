'use client'

import {
	getVisualLeafColumns,
	useDataGridState,
	useDataGridTable,
	useFirstMountedColumnIndex,
	useGridMessages,
	useMountedVisualColumns,
} from '@ez-kit/data-grid-react/kit'
import { Table as HeroTable, cn } from '@heroui/react'
import { Children, createContext, forwardRef, useContext, useRef } from 'react'
import { TableFooter as RacTableFooter } from 'react-aria-components'

import { asAriaStateCarrier, useAriaStateMirror } from './aria-state'

import type {
	TableProps,
	TableScrollProps,
	TbodyProps,
	TdProps,
	TfootProps,
	ThProps,
	TheadProps,
	TrProps,
} from '@ez-kit/data-grid-react'
import type { ComponentProps, Key } from 'react'

const HeaderContext = createContext(false)
const RowHeaderContext = createContext<string | undefined>(undefined)
const FallbackRowHeaderContext = createContext<string | undefined>(undefined)
const RowIdContext = createContext<Key | undefined>(undefined)
const EmptyTableContext = createContext(false)
const FooterWindowContext = createContext<number | undefined>(undefined)
const SpannedFooterRowContext = createContext<number | undefined>(undefined)

/**
 * The grid shell's scrollport, for this kit.
 *
 * HeroUI's own scroll container is the element that has to own both axes: `.table-root` is
 * `overflow: clip` over a `minmax(0, 1fr)` grid track — a hard width boundary nothing outside
 * it can scroll past — so the scrollport cannot live above it. Registering this slot is how the
 * kit says so: the shared layer's props land on the container that actually scrolls, and its
 * `ref` is what the pin shadows, infinite scroll and the row virtualizer drive.
 *
 * Before this existed, the shared layer's own div was the scrollport and this container nested
 * inside it, competing for the same axes (CSS Overflow 3 makes a non-`visible` value on one axis
 * compute the other to `auto`, so the inner one won while nothing bounded its height). ~55 lines
 * of this kit's stylesheet existed to relocate the bound back out, and two bugs (#103, #105) came
 * from the arrangement. Both are gone with it.
 *
 * The root gets a `data-slot` of its own: HeroUI hardcodes `data-slot="table"` on it, which would
 * now collide with the real `<table>` that the shared layer stamps that slot on.
 */
export function TableScroll({ children, ...props }: TableScrollProps) {
	const heroProps = props as unknown as ComponentProps<typeof HeroTable.ScrollContainer>

	return (
		<HeroTable data-slot='table-root'>
			<HeroTable.ScrollContainer {...heroProps}>{children}</HeroTable.ScrollContainer>
		</HeroTable>
	)
}

/**
 * The table itself. `HeroTable` and its scroll container moved up into {@link TableScroll}, so
 * this renders only the collection — which means the shared layer's `data-slot='table'` and its
 * `--grid-template-columns` land on the real `<table>` rather than on HeroUI's root, and the
 * `thead` / `tbody` / `tr` rules inherit the template from the element that owns it.
 */
export function Table({ children, onKeyDownCapture, ...props }: TableProps) {
	const messages = useGridMessages()
	const heroProps = asAriaStateCarrier(props) as unknown as ComponentProps<typeof HeroTable.Content>
	const ref = useRef<HTMLTableElement>(null)
	const rowHeader = useRowHeader()
	const collection = rowHeader.id !== undefined
	// One mirror for the whole grid, mounted on the element whose ref does land.
	useAriaStateMirror(ref, collection)
	if (!collection) {
		// A fallback row has one spanning cell, which a zero-column React Aria collection rejects.
		// Native markup preserves the existing empty/loading content without registering a column.
		return (
			<EmptyTableContext.Provider value={true}>
				<table
					aria-label={messages.grid.label}
					{...props}
					onKeyDownCapture={onKeyDownCapture}
					ref={ref}
				>
					{children}
				</table>
			</EmptyTableContext.Provider>
		)
	}

	return (
		<HeroTable.Content
			aria-label={messages.grid.label}
			{...heroProps}
			{...(onKeyDownCapture === undefined
				? {}
				: {
						render: (domProps) => (
							<table
								{...(domProps as ComponentProps<'table'>)}
								onKeyDownCapture={onKeyDownCapture}
							/>
						),
					})}
			ref={ref}
		>
			<RowHeaderContext.Provider value={rowHeader.id}>
				<FallbackRowHeaderContext.Provider value={rowHeader.fallbackId}>{children}</FallbackRowHeaderContext.Provider>
			</RowHeaderContext.Provider>
		</HeroTable.Content>
	)
}

// `forwardRef` rather than a `ref` prop: the shared layer measures the header through this ref to
// publish `--dg-header-height`, and on React 18 `ref` never reaches a function component's props.
export const Thead = forwardRef<HTMLTableSectionElement, TheadProps>(function Thead({ children, ...props }, ref) {
	const heroProps = props as unknown as ComponentProps<typeof HeroTable.Header>
	const table = useDataGridTable()
	const empty = useContext(EmptyTableContext)
	if (empty)
		return (
			<thead
				{...props}
				ref={ref}
			>
				{children}
			</thead>
		)
	// More than one level means the column defs nest (`columns[].columns`). This kit cannot render
	// the group rows — see {@link warnGroupedHeadersUnsupported} — so it keeps the leaf row, which
	// is the one that carries every affordance, and drops the rest.
	const headerRows = Children.toArray(children)
	const isGrouped = table.getHeaderGroups().length > 1 && headerRows.length > 1
	if (isGrouped) warnGroupedHeadersUnsupported()

	return (
		<HeroTable.Header
			{...heroProps}
			ref={ref}
		>
			<HeaderContext.Provider value={true}>{isGrouped ? headerRows.at(-1) : children}</HeaderContext.Provider>
		</HeroTable.Header>
	)
})

const IS_DEV = process.env.NODE_ENV !== 'production'

/** One warning per page, however many grouped grids render. */
let hasWarnedGroupedHeaders = false

/**
 * Grouped headers render flat in this kit, and say so once in development.
 *
 * HeroUI's table is a React Aria collection, and React Aria **removed** nested column support
 * before its GA — adobe/react-spectrum#5537 deleted it, and the request to bring it back
 * (adobe/react-spectrum#5263) has been open since 2023 with no API proposed. A `Column` nested in
 * a `Column` is not a collection node there: its children render as the parent cell's content, so
 * the leaves register as nothing and the collection throws `Cell count must match column count`
 * before a row is drawn.
 *
 * Dropping the group rows is the least bad answer available here. The alternative — painting a
 * second header outside the collection — means a `role="columnheader"` structure React Aria does
 * not know about, hand-written `aria-colspan`, and widths to re-sync on every resize, reorder and
 * hide. A flat header is a missing decoration; that would be a lying accessibility tree.
 *
 * The shadcn kit renders grouped headers correctly.
 */
function warnGroupedHeadersUnsupported(): void {
	if (!IS_DEV || hasWarnedGroupedHeaders) return
	hasWarnedGroupedHeaders = true
	console.warn(
		'[@ez-kit/data-grid-heroui] Grouped headers (`columns[].columns`) render flat in this kit: ' +
			'HeroUI builds on React Aria, which dropped nested column support before GA ' +
			'(adobe/react-spectrum#5537, still unresolved in #5263). The leaf columns render as usual — ' +
			'only the group row is missing. Use the shadcn kit if the group row matters.',
	)
}

export function Tbody(props: TbodyProps) {
	if (useContext(EmptyTableContext)) return <tbody {...props} />
	return <HeroTable.Body {...(props as unknown as ComponentProps<typeof HeroTable.Body>)} />
}

/**
 * The `<tfoot>` itself — React Aria's `TableFooter`, a collection section like `Header` and `Body`.
 *
 * It is imported from `react-aria-components` rather than from `@heroui/react` because HeroUI does
 * not re-export it: their own `Table.Footer` is a `<div>` *outside* the table, meant for
 * pagination, with none of the column grid. `HeroTable.Content` is React Aria's `Table`, so the
 * section lands in the collection it belongs to. The package is a peer of `@heroui/react` from
 * 3.2.3 on, so this adds no install for anyone already using the kit.
 *
 * This replaced a workaround: `react-aria-components` had no footer section until 1.18, a `<tfoot>`
 * was not a node the collection recognised, and it was silently dropped — so the kit lifted
 * `<DataGrid.Footer>` out of the children before the collection saw them, portalled it back into
 * the real `<table>` after the `<tbody>`, and flipped `Tr` / `Td` into a plain-DOM mode through a
 * context while it rendered. Four moving parts to place one element; all four are gone.
 */
export const Tfoot = forwardRef<HTMLTableSectionElement, TfootProps>(function Tfoot({ children, ...props }, ref) {
	const first = useFirstMountedColumnIndex()
	if (useContext(EmptyTableContext))
		return (
			<tfoot
				{...props}
				ref={ref}
			>
				{children}
			</tfoot>
		)
	return (
		<RacTableFooter
			{...(props as ComponentProps<typeof RacTableFooter>)}
			ref={ref}
		>
			<FooterWindowContext.Provider value={first}>{children}</FooterWindowContext.Provider>
		</RacTableFooter>
	)
})

// `forwardRef` for the same reason as {@link Thead}: pinned rows are measured through this ref.
export const Tr = forwardRef<HTMLTableRowElement, TrProps>(function Tr(
	{ children, onClick, onKeyDown, ...props },
	ref,
) {
	const inHeader = useContext(HeaderContext)
	const fallbackId = useContext(FallbackRowHeaderContext)
	const empty = useContext(EmptyTableContext)
	const firstFooterIndex = useContext(FooterWindowContext)
	if (empty)
		return (
			<tr
				{...props}
				onClick={onClick}
				onKeyDown={onKeyDown}
				ref={ref}
			>
				{children}
			</tr>
		)
	// Header rows render as a fragment: React Aria's `Column`s are the row, and a `<tr>` around
	// them would be a node the collection did not put there. Footer rows need no branch — they are
	// `Row`s of the footer section, the same collection node a body row is.
	if (inHeader) return <>{children}</>

	const propsWithData = props as TrProps & { 'data-row-id'?: Key; 'data-spanned-footer'?: 'true' }
	const maybeRowId = propsWithData.id ?? propsWithData['data-row-id']
	const rowId =
		typeof maybeRowId === 'symbol' ? undefined : typeof maybeRowId === 'bigint' ? String(maybeRowId) : maybeRowId
	const heroProps = asAriaStateCarrier(propsWithData) as unknown as ComponentProps<typeof HeroTable.Row>
	const content =
		propsWithData['data-spanned-footer'] === 'true' ? (
			<SpannedFooterRowContext.Provider value={firstFooterIndex}>{children}</SpannedFooterRowContext.Provider>
		) : (
			children
		)

	// `data-row-id` is passed through, not consumed: React Aria needs the value as its
	// collection `id` (it surfaces as `data-key`), but the attribute itself is part of the
	// react layer's row contract — see `row.tsx` — and a kit that swallows it breaks any CSS
	// or test written against `[data-row-id]` for that kit alone.
	return (
		<HeroTable.Row
			{...heroProps}
			{...(rowId === undefined ? {} : { id: rowId })}
			{...(onClick === undefined && onKeyDown === undefined
				? {}
				: {
						render: (propsOnDom) => {
							const domProps = propsOnDom as ComponentProps<'tr'>
							return (
								<tr
									{...domProps}
									onClick={(event) => {
										onClick?.(event)
										if (!event.defaultPrevented) domProps.onClick?.(event)
									}}
									onKeyDown={(event) => {
										onKeyDown?.(event)
										if (!event.defaultPrevented) domProps.onKeyDown?.(event)
									}}
								/>
							)
						},
					})}
			ref={ref}
		>
			{fallbackId === undefined ? content : <RowIdContext.Provider value={rowId}>{content}</RowIdContext.Provider>}
		</HeroTable.Row>
	)
})

// `forwardRef` for the same reason as {@link Thead} and {@link Tr}: `ThProps` declares the ref
// because a drag library is handed the `<th>` through it to move a column.
//
// Note this kit's chain is React 19 only, one level below here: HeroUI's own `Table.Column` is a
// plain function component that destructures `ref` out of its props, which is React 19 semantics.
// That is not a defect to work around — `@heroui/react` declares `react: >=19.0.0` — but it does
// mean the shared package's React 18 support does not extend through this kit, and the reason to
// write `forwardRef` here is the contract rather than a React 18 path that works end to end.
export const Th = forwardRef<HTMLTableCellElement, ThProps>(function Th({ pinned, className, colSpan, ...props }, ref) {
	const rowHeaderId = useContext(RowHeaderContext)
	const propsWithData = props as ThProps & { 'data-column-id'?: string }
	const columnId = propsWithData['data-column-id']
	const baseHeroProps = asAriaStateCarrier(props) as unknown as ComponentProps<typeof HeroTable.Column>
	const isRowHeader = rowHeaderId !== undefined && columnId !== undefined && columnId === rowHeaderId
	const mergedClassName = cn(className, pinned ? 'bg-surface-secondary' : undefined) ?? ''

	return (
		<HeroTable.Column
			{...baseHeroProps}
			{...(colSpan !== undefined && colSpan > 1 ? { colSpan } : {})}
			{...(columnId !== undefined ? { id: columnId } : {})}
			className={mergedClassName}
			{...(isRowHeader ? { isRowHeader: true } : {})}
			ref={ref}
		/>
	)
})

export function Td({ pinned, className, style, children, colSpan, onKeyDownCapture, ...props }: TdProps) {
	// Rows are CSS grids (see styles.css "grid column model"), and `colSpan` means nothing to a
	// grid item — a full-width fallback cell would sit in the first track. Span it explicitly,
	// the same way the shadcn kit's Td does. `colSpan` itself stays on the element for a11y.
	// An explicit unit span makes React Aria cache a local index on the following cell.
	// When that cell moves to the start, there is no predecessor left to reset the index.
	const spans = typeof colSpan === 'number' && colSpan > 1
	const fallbackId = useContext(FallbackRowHeaderContext)
	const rowId = useContext(RowIdContext)
	const empty = useContext(EmptyTableContext)
	const firstFooterIndex = useContext(SpannedFooterRowContext)
	const columnId = (props as TdProps & { 'data-column-id'?: string })['data-column-id']
	const needsName = rowId !== undefined && fallbackId !== undefined && fallbackId === columnId
	// The first cell of a spanning footer seeds React Aria's local indices. Renew it when
	// its position changes, and keep explicit spans so later cells always recompute from it.
	const spannedFooter = firstFooterIndex !== undefined
	const firstFooterCell = props['aria-colindex'] === firstFooterIndex
	const collectionKey = spannedFooter ? (firstFooterCell ? 'first' : 'following') : undefined
	const collectionSpan = spannedFooter || spans ? (colSpan ?? 1) : undefined
	const resolvedStyle = {
		...(spans && !('data-column-track' in props) ? { gridColumn: `1 / span ${String(colSpan)}` } : {}),
		...(pinned ? { backgroundColor: 'var(--dg-pin-cell-background)' } : {}),
		...style,
	}
	if (empty)
		return (
			<td
				{...props}
				colSpan={colSpan}
				className={className}
				style={resolvedStyle}
				onKeyDownCapture={onKeyDownCapture}
			>
				{children}
			</td>
		)
	return (
		<HeroTable.Cell
			key={collectionKey}
			{...asAriaStateCarrier(props)}
			{...(collectionSpan === undefined ? {} : { colSpan: collectionSpan })}
			className={cn(className) ?? ''}
			style={resolvedStyle}
			{...(onKeyDownCapture === undefined
				? {}
				: {
						// React Aria filters out capture handlers on its collection props.
						render: (propsOnDom) => {
							const domProps = propsOnDom as ComponentProps<'td'>
							return (
								<td
									{...domProps}
									onKeyDownCapture={(event) => {
										domProps.onKeyDownCapture?.(event)
										onKeyDownCapture(event)
									}}
								/>
							)
						},
					})}
		>
			{needsName ? <span data-slot='sr-only'>{String(rowId)}</span> : null}
			{children}
		</HeroTable.Cell>
	)
}

/**
 * The column react-aria should treat as each row's header.
 *
 * Read from the table instance, not from the JSX. This walked `Thead`'s children looking for a
 * `data-column-id` prop, which meant the kit depended on the exact element shape the shared layer
 * happened to render — so `<DataGrid.HeaderRow>` / `<DataGrid.HeaderCell>` coming between `Thead`
 * and `Th` hid every column from it, no column got `isRowHeader`, and react-aria threw
 * "A table must have at least one Column with the isRowHeader prop set to true".
 *
 * The first mounted data column names the row. When the viewport contains only system columns,
 * the first mounted column carries the row ID as an accessible name.
 */
function useRowHeader() {
	const table = useDataGridTable()
	const mounted = useMountedVisualColumns()
	const id = useDataGridState(() => {
		const current = mounted ?? getVisualLeafColumns(table)
		return current.find((column) => column.columnDef.meta?.isSystemColumn !== true)?.id ?? current[0]?.id
	})
	const fallbackId = id !== undefined && table.getColumn(id)?.columnDef.meta?.isSystemColumn === true ? id : undefined
	return { id, fallbackId }
}
