import { isFeatureEnabled, selectedIds } from '@ez-kit/data-grid-core'
import { useState } from 'react'

import { useGridComponents } from '../components-context'
import { type SelectionBarCallbackArgs } from '../use-data-grid'
import { shallow } from '../utils/shallow-equal'

import { resolveActionBarVariant } from './action-bar-variant'
import { BatchReview } from './batch-review'
import { buildActionItems } from './build-action-items'
import { useDataGridState, useDataGridTable } from './table-context'

import type {
	ActionBarDraftSection,
	ActionBarBatchSection,
	ActionBarSelectionSection,
	ActionBarVariant,
	DataTable,
	ErasedRow,
	GridFeatures,
} from '../types'
import type { Table } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * Build the `{ table, clearSelection, selectedRows }` argument passed to every selection
 * callback. Custom actions receive available row instances. Bulk deletion uses the selection IDs.
 */
export function buildSelectionBarArgs<TRow extends object>(
	table: Table<GridFeatures, TRow>,
): SelectionBarCallbackArgs<TRow> {
	return {
		table,
		clearSelection: () => {
			table.resetRowSelection()
		},
		selectedRows: table.getSelectedRowModel().rows,
	}
}

/**
 * What a `<DataGrid.ActionBar>` render function receives — the kit component's props, with the
 * selection section widened by the callback args a hand-rolled bar needs.
 *
 * `selection.onDelete` is the reason this is worth exposing: it already encodes the
 * confirmation protocol. With `deleting.bulk.confirmation` set it stages a pending bulk delete
 * and the shared `ConfirmDialog` runs the handler on confirm; without it the delete runs
 * outright. A hand-rolled bar that reached for the configured handler directly would silently
 * skip the prompt.
 */
export type DataGridActionBarRenderArgs<TRow extends object = ErasedRow> = {
	/** False when neither section has anything to show — animate out rather than unmounting. */
	open: boolean
	/** Resolved render mode — `'floating'` or `'inline'`. */
	variant: ActionBarVariant
	/** Absent when selection is off, `bar: false`, or no selection feature is registered. */
	selection?: ActionBarSelectionSection & SelectionBarCallbackArgs<TRow>
	/** Pending record changes and their controls. */
	batch?: ActionBarBatchSection
	draft?: ActionBarDraftSection
}

export type DataGridActionBarProps = {
	/**
	 * Extra markup rendered at the start of the selection section's controls, before the
	 * built-in Delete.
	 *
	 * The additive escape hatch, mirroring `<DataGrid.Toolbar>`: `children` replaces the bar,
	 * `start` / `end` add to the kit's. Use it for content that is not an action — a
	 * bulk-target select, a counter; a plain action belongs in `selection.bar.actions`, where
	 * the kit draws it.
	 *
	 * They feed the **selection section**, not the bar's two ends: their documented purpose is
	 * content about the selection, and the draft section has a fixed shape. Naming them for the
	 * bar while they feed one section is the smaller of the two confusions.
	 *
	 * `start` / `end`, not `left` / `right`: the bar is a flex row, so its two ends swap under
	 * RTL — same rule as the toolbar's slots and a column's `align`.
	 */
	start?: ReactNode
	/** See {@link DataGridActionBarProps.start}. Rendered after the custom actions. */
	end?: ReactNode
	/**
	 * Custom bar content, replacing the kit's `ActionBar` component.
	 *
	 * Nothing is rendered — `children` included — while both sections are absent, so a custom
	 * bar never appears with nothing to act on. `open` is passed through rather than gating, so
	 * a custom bar can animate its own enter/exit instead of unmounting.
	 *
	 * @example
	 * ```tsx
	 * <DataGrid.ActionBar>
	 *   {({ open, selection, draft }) =>
	 *     open ? (
	 *       <div>
	 *         {selection && <span>{selection.count} selected</span>}
	 *         {selection?.onDelete && <button onClick={selection.onDelete}>Delete</button>}
	 *         {draft && <button onClick={draft.onApply}>Apply</button>}
	 *       </div>
	 *     ) : null
	 *   }
	 * </DataGrid.ActionBar>
	 * ```
	 */
	children?: ReactNode | ((args: DataGridActionBarRenderArgs) => ReactNode)
}

/**
 * The grid's one action bar, with a live section per concern: the current selection, and the
 * pending draft.
 *
 * It is **one** component on purpose. The two sections used to be two components, each drawing
 * a whole bar and kept apart by a `return null` in the selection one — a gate that only re-ran
 * when `rowSelection` changed. A draft edit changes no `rowSelection`, so the gate never ran
 * and both bars mounted at the same sticky position. Two pieces of chrome that pretend to be
 * one bar can only stay consistent while every gate that hides one of them re-runs in lockstep
 * with the other, so a subscription fix would only have postponed the next instance of it.
 *
 * The built-in sections select their displayed selection and draft answers. Opaque action
 * callbacks retain their whole-state compatibility subscription because they may read any
 * table answer.
 *
 * Both sections are live at once: the selection is valid against the **applied** query, which
 * is what the user is looking at, and the set only goes stale after Apply — which
 * `table.draft.apply()` already handles by clearing the selection in the same state change.
 */
export function ActionBar({ children, start, end }: DataGridActionBarProps = {}) {
	const table = useDataGridTable()
	const hasCustomActions = table.grid.selection.bar?.actions !== undefined || typeof children === 'function'
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- batchFeature is optional at runtime; see feature-optionality.test.tsx
	const hasBatch = table.batch !== undefined && table.options.batch !== undefined
	const model = useDataGridState(
		(state) => {
			const selectedRows =
				table.grid.selection.bar !== undefined && table.options.enableRowSelection
					? buildSelectionBarArgs(table).selectedRows
					: []
			// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime-optional deleting feature
			const pendingDeleteIds = state.deleting?.pendingIds
			const rowIds =
				table.grid.selection.bar !== undefined && table.options.enableRowSelection
					? selectedIds(state.rowSelection)
					: []
			const targets = hasBatch && rowIds.length && table.options.deleting?.bulk ? table._bulkTargets(rowIds) : rowIds
			return {
				deleteCount: targets.length,
				count: rowIds.length,
				batchCount: hasBatch ? table.batch.getPendingCount() : 0,
				applying: hasBatch && table.batch.isApplying(),
				canApply: hasBatch && table.batch.canApply(),
				incompatible: hasBatch && table._batch.hasIncompatibleFields(),
				callbackState: hasCustomActions ? state : null,
				selectedRows,
				deleteDisabled: !targets.length || targets.some((id) => pendingDeleteIds?.includes(id)),
				dirty: table.options.draft === true && table.draft.isDirty(),
				pendingCount: table.options.draft === true ? table.draft.getPendingCount() : undefined,
			}
		},
		{
			compare: (a, b) =>
				a.callbackState === b.callbackState &&
				a.deleteDisabled === b.deleteDisabled &&
				a.count === b.count &&
				a.deleteCount === b.deleteCount &&
				a.batchCount === b.batchCount &&
				a.applying === b.applying &&
				a.canApply === b.canApply &&
				a.incompatible === b.incompatible &&
				a.dirty === b.dirty &&
				shallow(a.pendingCount, b.pendingCount) &&
				shallow(a.selectedRows, b.selectedRows),
		},
	)
	const { ActionBar: ActionBarComponent } = useGridComponents().core

	const selection = buildSelectionSection(
		table,
		start,
		end,
		model.selectedRows,
		model.count,
		model.deleteCount,
		model.deleteDisabled,
	)
	const draft = buildDraftSection(table, model.dirty, model.pendingCount)
	const batch = useBatchActionBarSection(table, model)
	const variant = resolveActionBarVariant(table)
	// A `selection` section with `count: 0` is normal while a floating bar animates out, so
	// `open` asks what there is to act on rather than which sections exist.
	const open = (selection?.count ?? 0) > 0 || draft !== undefined || batch !== undefined

	if (selection === undefined && draft === undefined && batch === undefined) return null

	const sections = {
		...(batch ? { batch } : {}),
		...(selection !== undefined ? { selection } : {}),
		...(draft !== undefined ? { draft } : {}),
	}

	if (children !== undefined) {
		return typeof children === 'function' ? children({ open, variant, ...sections }) : children
	}

	return (
		<ActionBarComponent
			open={open}
			variant={variant}
			{...sections}
		/>
	)
}

/**
 * The selection half, or `undefined` when there is no selection to act on.
 *
 * `table.grid.selection.bar` is resolved by `useDataGrid`: `undefined` already means "no bar" —
 * selection off, `bar: false` or `bar: { enabled: false }` — so nothing is re-derived here.
 */
function buildSelectionSection(
	table: DataTable<GridFeatures, ErasedRow>,
	start: ReactNode,
	end: ReactNode,
	selectedRows: SelectionBarCallbackArgs['selectedRows'],
	count: number,
	deleteCount: number,
	deleteDisabled: boolean,
): (ActionBarSelectionSection & SelectionBarCallbackArgs) | undefined {
	const config = table.grid.selection.bar
	if (config === undefined || !table.options.enableRowSelection) return undefined

	const callbackArgs = buildSelectionBarArgs(table)
	callbackArgs.selectedRows = selectedRows
	const { onClear: onClearHandler } = config

	// One entry point for both paths: `deleting.bulk.request` stages a pending delete when
	// `deleting.bulk.confirmation` is set and runs it outright otherwise, so the bar never has
	// to know which of the two it is looking at.
	const onDelete =
		table.options.deleting !== undefined && isFeatureEnabled(table.options.deleting.bulk)
			? () => {
					table.deleting.bulk.request()
				}
			: undefined

	// The grid always clears — the handler is told what was selected, never asked to finish
	// the job. `callbackArgs` is built above, so `selectedRows` is still the pre-reset set.
	const onClear = () => {
		callbackArgs.clearSelection()
		onClearHandler?.(callbackArgs)
	}

	const actions = config.actions ? buildActionItems(config.actions(callbackArgs)) : undefined

	return {
		...callbackArgs,
		count,
		selectedRows,
		onClear,
		...(onDelete !== undefined ? { onDelete, deleteDisabled, ...(count !== deleteCount ? { deleteCount } : {}) } : {}),
		...(actions !== undefined ? { actions } : {}),
		...(start !== undefined ? { start } : {}),
		...(end !== undefined ? { end } : {}),
	}
}

/** The pending-draft half, or `undefined` when `draft` is off or the draft is clean. */
function buildDraftSection(
	table: DataTable<GridFeatures, ErasedRow>,
	dirty: boolean,
	pending: ActionBarDraftSection['pending'] | undefined,
): ActionBarDraftSection | undefined {
	if (table.options.draft !== true || !dirty || pending === undefined) return undefined

	return {
		pending,
		onApply: () => {
			table.draft.apply()
		},
		onReset: () => {
			table.draft.reset()
		},
	}
}
function useBatchActionBarSection(
	table: DataTable<GridFeatures, ErasedRow>,
	{
		batchCount: pending,
		applying: isApplying,
		canApply,
		incompatible,
	}: {
		batchCount: number
		applying: boolean
		canApply: boolean
		incompatible: boolean
	},
): ActionBarBatchSection | undefined {
	const [reviewOpen, setReviewOpen] = useState(false)
	const [failed, setFailed] = useState(false)
	if (!pending && !isApplying) {
		// Reset this section alone, preserving selection, filter controls and their focus.
		if (reviewOpen) setReviewOpen(false)
		if (failed) setFailed(false)
		return undefined
	}
	const messages = table.grid.messages.batch
	const error = incompatible ? messages.incompatible : failed ? messages.failed : undefined
	return {
		pending,
		isApplying,
		canApply,
		reviewOpen,
		review: reviewOpen ? <BatchReview /> : null,
		...(error ? { error } : {}),
		onReview: () => {
			setReviewOpen(true)
		},
		onCloseReview: () => {
			setReviewOpen(false)
		},
		onApply: () => {
			setFailed(false)
			const generation = table._batch.generation
			void table.batch.apply().then(
				() => {
					if (generation === table._batch.generation) setReviewOpen(false)
				},
				() => {
					if (generation === table._batch.generation) setFailed(true)
				},
			)
		},
		onReset: () => {
			table.batch.reset()
		},
	}
}
