import { makeObjectMap } from '@tanstack/table-core'

import { readForeignSlice, writeForeignSlice } from '../../feature-state'
import { gridWriteContext, hasPendingGridOptions } from '../../write-context'

import type { AnyTable } from '../../feature-state'
import type { RowData, RowSelectionState, TableFeature, TableFeatures } from '@tanstack/table-core'

export type OriginalRows<TRow = object> = Readonly<Partial<Record<string, TRow>>>

declare module '@tanstack/table-core' {
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface Plugins {
		rowSelectionDataFeature: TableFeature
	}

	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface TableState_FeatureMap {
		rowSelectionDataFeature: { rowSelectionData: OriginalRows }
	}

	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface TableState_All {
		rowSelectionData?: OriginalRows
	}

	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions, @typescript-eslint/no-unused-vars
	interface TableOptions_FeatureMap<TFeatures extends TableFeatures, TData extends RowData> {
		rowSelectionDataFeature: { keepSelectedRows?: boolean }
	}
}

/** Retains the original records associated with the native rowSelection slice. */
export const rowSelectionDataFeature: TableFeature = {
	getInitialState: (state) => ({ rowSelectionData: {}, ...state }),
	resetTableInstanceData: syncRowSelectionData,
}

type SelectionDataTable = AnyTable & {
	getCoreRowModel: () => { rowsById: Record<string, { original: object }> }
}

export function keepsSelectedRows(options: object): boolean {
	return (options as { keepSelectedRows?: boolean }).keepSelectedRows === true
}

/** @internal Return the explicitly selected IDs. */
export function selectedIds(selection: RowSelectionState | undefined): string[] {
	// An external selection atom can contain false at runtime.
	return Object.keys(selection ?? {}).filter((id) => selection?.[id] === true)
}

export function originalRowsForIds<TRow>(rows: OriginalRows<TRow>, ids: readonly string[]): OriginalRows<TRow> {
	const originals = makeObjectMap<TRow>()
	for (const id of ids) {
		const original = Object.hasOwn(rows, id) ? rows[id] : undefined
		if (original !== undefined) originals[id] = original
	}
	return originals
}

/** @internal Resolve the selected originals against committed input and the retained records. */
export function resolveRowSelectionData(
	table: SelectionDataTable,
	selection = readForeignSlice(table, 'rowSelection'),
	supplied?: OriginalRows,
): OriginalRows | undefined {
	const previous = readForeignSlice(table, 'rowSelectionData')
	if (previous === undefined) return undefined

	const context = gridWriteContext(table)
	const pendingOptions = context !== undefined && hasPendingGridOptions(table.options, context)
	const options = pendingOptions ? context.options : table.options
	if (!keepsSelectedRows(options) || context?.selectionReady === false) {
		return Object.keys(previous).length === 0 ? previous : {}
	}

	const ids = selectedIds(selection)
	if (ids.length === 0) return Object.keys(previous).length === 0 ? previous : {}

	const available = pendingOptions ? context.rowsById : table.getCoreRowModel().rowsById
	const originals = makeObjectMap<object>()
	for (const id of ids) {
		const original =
			(Object.hasOwn(available, id) ? available[id]?.original : undefined) ??
			(supplied && Object.hasOwn(supplied, id) ? supplied[id] : undefined) ??
			(Object.hasOwn(previous, id) ? previous[id] : undefined)
		if (original !== undefined) originals[id] = original
	}

	const idsWithData = Object.keys(originals)
	const matches = (rows: OriginalRows): boolean =>
		idsWithData.length === Object.keys(rows).length &&
		idsWithData.every((id) => Object.hasOwn(rows, id) && rows[id] === originals[id])

	if (matches(previous)) return previous
	return supplied !== undefined && matches(supplied) ? supplied : originals
}

/** @internal Reconcile retained originals after a selection or data update. */
export function syncRowSelectionData(table: SelectionDataTable): void {
	const next = resolveRowSelectionData(table)
	if (next !== undefined && next !== readForeignSlice(table, 'rowSelectionData')) {
		writeForeignSlice(table, 'rowSelectionData', next)
	}
}
