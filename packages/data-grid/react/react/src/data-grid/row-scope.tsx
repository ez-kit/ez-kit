import { RowMoveDirection } from '@ez-kit/data-grid-core'
import { useMemo } from 'react'

import { useGridComponents } from '../components-context'
import { mergeRefs } from '../utils/merge-refs'
import { getRowDropIndex } from '../utils/row-drop-order'
import { isTextEntryTarget } from '../utils/text-entry-target'

import { useAriaRowIndexAttrs } from './aria-row-index'
import { ariaExpandedAttrs } from './aria-state'
import { DragAxis, DragSurface, useDndEnabled, useSortableItem } from './dnd'
import { ROW_DRAGGING_ATTR } from './dnd/dragging-attrs'
import { ExpandedRow } from './expanded-row'
import { useRowNavigationProps } from './keyboard-navigation'
import { RowProvider } from './row-context'
import { RowDragHandle } from './row-drag-handle'
import {
	useRegisterRowDrag,
	useRenderedRowIds,
	useReportActiveDraggingRow,
	useShouldReportUnpublishedRow,
} from './row-drag-registry'
import { useDataGridState, useDataGridTable, useRenderCallbackState } from './table-context'

import type { RowRootProps } from './row-context'
import type { RowDragValue } from './row-drag-registry'
import type { GridFeatures } from '../types'
import type { RowPropsResolver } from '../use-data-grid'
import type { Row } from '@tanstack/table-core'
import type { KeyboardEvent, ReactNode, Ref } from 'react'

const IS_DEV = process.env.NODE_ENV !== 'production'

/** One registration, placed above the entire row whether its host is built-in or custom. */
export function RowScope<TRow extends object>({
	row,
	rowRootProps,
	showExpandedPanel = false,
	expandedRowRef,
	children,
}: {
	row: Row<GridFeatures, TRow>
	rowRootProps?: RowRootProps | undefined
	showExpandedPanel?: boolean
	expandedRowRef?: Ref<HTMLTableRowElement> | undefined
	children: ReactNode
}) {
	const DragHandle = useGridComponents().core.RowDragHandle ?? RowDragHandle
	const table = useDataGridTable<TRow>()
	// A crossing back out of the erased world, and the mirror of the one `useDataGrid` makes
	// when it stores this resolver. `table.grid` is row-erased (see `ErasedRow`), so the stored
	// resolver is typed against `never`; the row we hold here is the very one the consumer wrote
	// it against, so re-instantiating it at `TRow` restores the type it had before erasure.
	const resolveRowProps = table.grid.rowProps as RowPropsResolver<TRow> | undefined
	useRenderCallbackState(resolveRowProps !== undefined)
	// Selection state is derived, not read: a parent row counts as selected through its
	// children, which only TanStack knows. The selector therefore ignores its argument and
	// re-derives on every store change — it returns a boolean, so `useSyncExternalStore` bails
	// out unless *this* row's selectedness actually flipped, and the body (which deliberately
	// does not subscribe to `rowSelection`) keeps its narrow re-render.
	//
	// The attribute is `data-row-selected`, not the obvious `data-selected`, because React Aria
	// reserves that one: its `Row` writes `data-selected={state.isSelected || undefined}` as a
	// literal *after* spreading incoming props, so a kit built on RAC (heroui) always erases a
	// value passed from here — RAC's selection manager is idle, since the grid's selection lives
	// in TanStack. `data-row-*` is this layer's own namespace and nothing overwrites it.
	// Optional-called: this runs for every row of every grid, and the method only exists once
	// `rowSelectionFeature` is registered — so a grid with selection off could not render a row.
	// The system-column read in `cell.tsx` is genuinely conditional and needs no guard; this one
	// is not, which is why a sweep that looked at the selection path missed it.

	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- optional batch feature
	const batchStatus = useDataGridState(() => table.options.batch && table.batch?.getRowStatus(row.id))
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional selection feature
	const isSelected = useDataGridState(() => row.getIsSelected?.() ?? false)

	/**
	 * `aria-selected` rides on the same state, and is written only for a row that *can* be
	 * selected: on a grid with no selection the attribute would announce every row as
	 * selectable and none as chosen. `enableRowSelection` is `hasSelection` in core, so the
	 * optional call answers both questions at once — feature registered, and selection
	 * configured.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice; see the FEATURE GUARDS note in types.ts
	const canSelect = row.getCanSelect?.() ?? false
	const ariaRowIndexAttrs = useAriaRowIndexAttrs(row)

	/**
	 * `aria-expanded`, for a tree row, a sub-content row, or any other row the table reports as
	 * expandable.
	 *
	 * Subscribed rather than read once: `getIsExpanded` answers from the `expanded` slice, and a
	 * row that is opened from anywhere other than its own chevron — a controlled `expanded` prop,
	 * an "expand all" control, a restored state snapshot — re-renders only because of this read.
	 * Both calls are optional: `rowExpandingFeature` is not structural, and this line runs for
	 * every row of every grid.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice; see the FEATURE GUARDS note in types.ts
	const canExpand = row.getCanExpand?.() ?? false
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice; see the FEATURE GUARDS note in types.ts
	const isExpanded = useDataGridState(() => row.getIsExpanded?.() ?? false)

	/**
	 * `data-group-row` — this row is a synthetic group, not a record.
	 *
	 * Namespaced for the reason `data-row-selected` is: React Aria's `Row` writes its own
	 * `data-*` set after spreading what it was handed, so a name it already uses is erased in the
	 * heroui kit. Checked against that set — it writes `data-expanded`, `data-level`,
	 * `data-selected`, `data-placeholder` and friends, and nothing called `data-group-row`.
	 *
	 * Both kits' stylesheets target it, and so does every guard below that has to know a row is
	 * not a record — editing, deleting and the row actions have nothing to act on here.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional feature slice; see the FEATURE GUARDS note in types.ts
	const isGroupRow = row.getIsGrouped?.() ?? false

	const canMove = table.grid.ordering.row

	/**
	 * The row's registration with the drag adapter.
	 *
	 * Called **unconditionally**, whatever the grid registered — it is a hook, and the port's no-op
	 * exists precisely so this line is the same line in a grid with no drag. What varies is
	 * `disabled`, and what it gates is whether the item can be picked up at all.
	 *
	 * `disabled` carries only what is knowable here: ordering switched off, and a synthetic group
	 * row, which is not a record and has nothing to reorder. Every other refusal — a pin band, a
	 * parent, an applied sort or grouping — is the drop helpers' business and is applied on release.
	 * That split is the PRD's boundary model: locked items are not draggable, and the rest is
	 * refused at the commit rather than signalled mid-drag.
	 *
	 * The index is this row's **position in the row model**, from `getRowDropOrder` — not `row.index`,
	 * which is a row's place among its parent's children in the *core* model and agrees with a
	 * rendered position only on page one of a flat, unfiltered grid. On page two the indices start at
	 * the page offset; under a filter the run has gaps; with tree rows a sub-row duplicates a
	 * top-level one. Each breaks the density `DragSpec.index` requires, and the failure is silent.
	 * That helper's docblock has the account, and `GridDndProvider` resolves a drop against the same
	 * list.
	 *
	 * Gated on the adapter first, which is a performance requirement rather than tidiness: the lookup
	 * shares a cached index map across rows, so a grid with no drag — which is most grids — must not pay for it.
	 * The same *performance* gate `header-cell.tsx` puts in front of its own; what that file does with
	 * a `-1` is deliberately not the same, and the note below says why.
	 *
	 * **The `0` fallback is a known-imperfect last resort, and the honest account of it is this.** The
	 * list covers every row the built-in bodies render — the pinned bands included, which is why it is
	 * not `getRowModel().rows` — so `-1` needs a hand-written body rendering a `<DataGrid.Row>` for a
	 * row none of those lists contains. Such a row registers at `0`, and if another row already holds
	 * `0` that is a **duplicate**, which kills the axis exactly as a gap would. A negative index would
	 * be worse still. The clean answer is the header's: `header-cell.tsx` renders a *different
	 * component* for a non-participant so no sortable registers at all, and doing that here means
	 * splitting this component in two, which is a larger change than this fix. Recorded rather than
	 * papered over.
	 */
	const isDndEnabled = useDndEnabled()
	const publishedRowIds = useRenderedRowIds()
	const shouldReportUnpublishedRow = useShouldReportUnpublishedRow()
	const dropIndex = useDataGridState(() => (isDndEnabled ? getRowDropIndex(table, publishedRowIds, row.id) : 0))
	/*
	 * A published list that does not contain this row is a **defect**, not a fallback case: a
	 * virtualized body publishes the window plus the row it is holding through a drag, so every row
	 * it renders is in it by construction. Before the row was held, this was the live path — the
	 * source unmounted mid-gesture, `indexOf` returned `-1`, `Math.max` clamped it to `0`, and the
	 * dragged row silently landed at the top of the grid instead of where it was dropped. Reported
	 * once per row so a regression is visible rather than arithmetic.
	 */
	if (IS_DEV && isDndEnabled && publishedRowIds !== null && dropIndex < 0 && shouldReportUnpublishedRow(row.id)) {
		console.error(
			`<DataGrid.Row> for row "${row.id}" is not in the list its body published, so it has no ` +
				'position in the drag index space and a drop involving it will resolve to the wrong row. ' +
				'A virtualized body must publish the window plus the row being dragged.',
		)
	}
	// The grip follows `ordering.row.controls`, the keyboard below does not: a `'step'` row is not
	// picked up, and still answers `Alt+Arrow`.
	const isDraggable = isDndEnabled && table.grid.ordering.rowControls.drag && !isGroupRow
	const sortable = useSortableItem({
		id: row.id,
		index: Math.max(dropIndex, 0),
		axis: DragAxis.Row,
		surface: DragSurface.Table,
		disabled: !isDraggable,
	})
	/*
	 * Everything downstream reads `drag`, never `sortable` directly — including the attribute. A
	 * row that cannot be picked up cannot be dragging, whatever an adapter reports for an item it
	 * was handed as `disabled`; reading the raw hook for the attribute let a grid with ordering off
	 * stamp it on every row.
	 *
	 * The attribute is `data-row-dragging`, **not** the obvious `data-dragging`, and for the reason
	 * `data-row-selected` is not `data-selected`: React Aria's `Row` writes its own `data-*` set
	 * *after* spreading the props it was handed, and `data-dragging` is one of its own — it supports
	 * dragging natively. In the heroui kit the value was therefore replaced by RAC's empty string,
	 * so the attribute was present and said nothing. `data-row-*` is this layer's namespace.
	 */
	const drag: RowDragValue | null = isDraggable
		? { handleRef: sortable.handleRef, isDragging: sortable.isDragging }
		: null
	/*
	 * Memoised over the two refs it joins: React calls a *changed* ref callback with `null` and
	 * then the node, so a fresh merge every render would detach and reattach both — re-registering
	 * the draggable in the middle of a gesture. See `mergeRefs`.
	 */
	useRegisterRowDrag(row.id, drag)
	/*
	 * Keeps a virtualized body rendering this row after the window has scrolled past it. Derived
	 * `drag`, never `sortable`, so a row the grid refused cannot pin itself active — DRAG_STATE_IS_
	 * DERIVED_NOT_RAW, the same rule the attribute above follows.
	 */
	useReportActiveDraggingRow(row.id, drag?.isDragging ?? false)

	/**
	 * `Alt+ArrowUp` / `Alt+ArrowDown` move the row one step.
	 *
	 * On the `<tr>`, reached by bubbling from whatever inside the row has focus — the selection
	 * checkbox, an inline action button, the overflow trigger. Same arrangement the header uses,
	 * where the handler sits on the `<th>` and is reached from the sort affordance's
	 * `tabIndex={0}`: no roving tabindex and no focus model of the grid's own.
	 *
	 * The menu entries are the discoverable affordance, but both kits' menus close on select, so
	 * a row travelling five places would mean five open-click cycles. This is the repeatable
	 * path, and the keyboard equivalent WCAG 2.1.1 asks of a drag handle anyway.
	 *
	 * Note it reaches the row only in a kit whose `Tr` forwards `onKeyDown`. React Aria's `Row`
	 * does not — the same upstream constraint that keeps `Alt+Arrow` column reordering out of
	 * the heroui kit (#223) — so there the menu entries are the whole affordance.
	 */
	const onRowKeyDown = canMove
		? (e: KeyboardEvent<HTMLTableRowElement>) => {
				if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
				/*
				 * This row is being dragged, **by any means**: the drag owns it until it is
				 * dropped, and reordering it from under a live gesture is not something to offer
				 * as an alternative — the position the user is dragging towards is the one that
				 * counts, and moving the row underneath invalidates it.
				 *
				 * During a *keyboard* drag that also removes a genuine double-move: dnd-kit's
				 * sensor takes the same arrows, so one press moved the row twice, once per handler.
				 * During a *pointer* drag the sensor is idle for keystrokes
				 * (`@dnd-kit/dom@0.1.21`, `index.js:1611` — it refuses while an operation is
				 * non-idle), so the chord is simply dropped, and that is the accepted trade rather
				 * than an oversight.
				 *
				 * It has to be here rather than in the grid's focus model, which also stands down
				 * on a drag: this handler is on the `<tr>`, below the element that one listens on,
				 * so it has already acted by the time the event bubbles up there.
				 *
				 * Derived `drag`, never `sortable` — DRAG_STATE_IS_DERIVED_NOT_RAW, the rule
				 * `data-row-dragging` and `useReportActiveDraggingRow` above both follow.
				 */
				if (drag?.isDragging === true) return
				// Only a control that owns `Alt+Arrow` keeps it — a text field moving by word, a
				// native select opening. A checkbox or a button does not, and a row has nothing
				// else to focus, so a predicate counting those would refuse every event here.
				if (isTextEntryTarget(e)) return
				const direction = e.key === 'ArrowUp' ? RowMoveDirection.Up : RowMoveDirection.Down
				if (!table.ordering.canMoveRow(row.id, direction)) return
				e.preventDefault()
				table.ordering.moveRow(row.id, direction)
			}
		: undefined
	const navigationProps = useRowNavigationProps()
	const positioningRef = rowRootProps?.ref
	const sortableRef = sortable.ref
	const ref = useMemo(() => mergeRefs<HTMLTableRowElement>(positioningRef, sortableRef), [positioningRef, sortableRef])
	const rootProps = {
		...rowRootProps,
		...navigationProps,
		ref,
		'data-slot': 'tr',
		'data-row-id': row.id,
		'data-batch': batchStatus === 'clean' ? undefined : batchStatus,
		'data-row-selected': isSelected ? 'true' : undefined,
		'data-group-row': isGroupRow ? 'true' : undefined,
		...(canSelect ? { 'aria-selected': isSelected } : {}),
		...ariaRowIndexAttrs,
		...ariaExpandedAttrs(canExpand, isExpanded),
		'data-depth': row.depth || undefined,
		'data-pinned': rowRootProps?.['data-pinned'],
		'data-virtual': rowRootProps?.['data-virtual'],
		onKeyDown: onRowKeyDown,
		'data-movable': canMove ? 'true' : undefined,
		[ROW_DRAGGING_ATTR]: drag?.isDragging ? 'true' : undefined,
	}
	const value = {
		table,
		row,
		rootProps,
		optionProps: resolveRowProps?.(row),
		dragHandle: drag ? <DragHandle rowId={row.id} /> : null,
		isDragging: drag?.isDragging ?? false,
	}

	return (
		<RowProvider value={value}>
			{children}
			{showExpandedPanel &&
				rowRootProps?.['data-virtual'] !== 'row-held' &&
				isExpanded &&
				table.grid.expanding.component && (
					<ExpandedRow
						row={row}
						rowRef={expandedRowRef}
					/>
				)}
		</RowProvider>
	)
}
