'use client'

import { useMemo } from 'react'

import { useColumnWindow } from './data-grid/column-window-context'

/**
 * What a UI kit's components call at runtime — the counterpart to `./contract`, which is what a
 * UI kit implements.
 *
 * Its own build entry, and the reason is measured. Nearly every block in both kits imports
 * `useGridMessages` from the package root, a few also `PAGE_GAP`, `ActionBarVariant` or
 * `isGridMenuItemSlot`. The root is one pre-bundled file that a bundler shakes nothing out of,
 * so each of those one-line imports anchored the whole of it: before this entry existed, a kit's
 * `textCellType` bundled to roughly the size of the entire adapter, which made splitting the kits
 * into per-feature entries buy almost nothing.
 *
 * The hooks here are deliberately the context-reading ones a block can call on its own. Nothing
 * that builds or owns a grid belongs here — that is the root's job, and pulling it in would put
 * the anchor back.
 *
 * Everything stays exported from the root too, so this entry is an option rather than a migration.
 */

export { useGridMessages } from './use-grid-messages'
export { useGridOptions } from './use-grid-options'
export { useGridComponents } from './components-context'
export { useDataGridState, useDataGridTable } from './data-grid/table-context'

// A column panel built on a react-aria collection mounts this on the collection. It imports only the
// dragging attribute's name, so a block calling it pays for no part of the drag stack.
export { useColumnDragKeyboardGuard, useSortDragKeyboardGuard } from './data-grid/dnd/keyboard-guard'
// A popover around the sort builder reads it to tell a drag's `Escape` from its own dismissal.
export { SORT_DRAGGING_SELECTOR } from './data-grid/dnd/dragging-attrs'

// A list with a step pair keeps keyboard focus on it across a step — both kits' sort builder.
export { StepSide, useStepFocus } from './data-grid/use-step-focus'
export type { StepFocus, StepSlots } from './data-grid/use-step-focus'

// Menu model — the kits' `Menu` and every block that contributes an item read these.
// `isGridMenuIcon` sits here beside `GridMenuIcon` on purpose: both kits' `icons.tsx` imports the
// pair, and leaving one of them off would have kept that file importing from the root, i.e. the
// whole adapter. A binding missing from this entry is not a smaller cost, it is the full one.
export { GridMenuIcon, GridMenuVariant, isGridMenuIcon, isGridMenuItemSlot, toMenuSections } from './menu'

// Closed sets a block names when it renders a variant, a state or a direction. Each is an inert
// `const` object, so the set is cheap to carry and expensive to omit — see the note above.
export { ActionBarVariant, ActionsCellState, ColumnSortDirection, LoadMoreTrigger, SortDirection } from './types'

// Cell-type vocabulary a kit's own cell renderers name. From `@ez-kit/data-grid-core`, which
// reaches the kits only through this package — and, before this entry, only through its root.
export { ItemStatus, LINK_HREF_VALUE_TOKEN, LinkTarget } from '@ez-kit/data-grid-core'

// A kit's own cell type that labels its values from a column's `useItems` list reads it here.
export { ItemsSourceSlot, useItemsSource } from './items-source'
export type { ItemsSourceSnapshot } from './items-source'

// Pure helpers: content and structure the kits render but must not re-derive.
export { buildPageWindow, PAGE_GAP, DEFAULT_PAGE_SIBLINGS, DEFAULT_PAGE_BOUNDARIES } from './data-grid/page-window'
export { buildPaginationLabel } from './data-grid/pagination-label'
export { buildMultiSelectLabel } from './data-grid/multi-select-label'
export { buildColumnMenuSections, ColumnActionId } from './data-grid/column-menu-sections'
export { useBetweenValue, BetweenBranch } from './data-grid/use-between-value'
export { useInfiniteScroll } from './data-grid/use-infinite-scroll'

// Layout helpers a kit's table primitives need to place cells correctly.
export { getCommonPinStyles } from './utils/pin-styles'
export { getColumnSizeVars } from './utils/column-size-vars'
export { getVisualLeafColumns } from './utils/visual-column-order'

/** Columns registered by a windowed collection in the visual order they appear. */
export function useMountedVisualColumns() {
	const window = useColumnWindow()
	return useMemo(() => window?.tracks.map((track) => track.column), [window])
}

/** One-based logical index of the first column registered in a windowed collection. */
export function useFirstMountedColumnIndex(): number | undefined {
	const first = useColumnWindow()?.tracks[0]
	return first ? first.index + 1 : undefined
}
