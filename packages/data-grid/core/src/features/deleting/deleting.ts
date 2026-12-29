import {
	assignTableInstanceData,
	readForeignSlice,
	readOwnSlice,
	writeForeignSlice,
	writeOwnSlice,
} from '../../feature-state'
import { featureConfig, isFeatureEnabled } from '../../utils/feature-flag'
import { gridActionRows, gridWriteContext } from '../../write-context'
import { batchInternalsOf } from '../batch/internal'
import { keepsSelectedRows, originalRowsForIds, selectedIds } from '../selection/row-selection-data'

import type { AnyTable } from '../../feature-state'
import type { FeatureToggle } from '../../utils/feature-flag'
import type { OriginalRows } from '../selection/row-selection-data'
import type { Row, RowData, RowSelectionState, TableFeature, TableFeatures } from '@tanstack/table-core'

/**
 * A row, as this feature's **public** context types name it.
 *
 * `Row` is generic over the table's feature set in v9, and these types are handed to a consumer's
 * callback without knowing it — so `TableFeatures` here is the **widest** row, not a neutral one.
 * `interface TableFeatures extends Partial<CoreFeatures>, Partial<StockFeatures>, Partial<Plugins>`
 * (`types/TableFeatures.d.ts:140`), so `keyof TableFeatures` is every feature key and
 * `ExtractFeatureMapTypes` (`:39`) intersects **every** `Row_FeatureMap` entry rather than none.
 * Concretely: a consumer whose table omits `rowSelectionFeature` still gets a context row typed
 * with `getIsSelected`, which does not exist on it at runtime.
 *
 * That over-claim is accepted, because every alternative is worse rather than because it is
 * harmless. Making these types generic over `TFeatures` would be a breaking change to a documented
 * API with no inference variable to carry the feature set from the table to a sibling config field
 * — the shape of problem the `ColumnInputRenderer` note in `../../column/types.ts` describes.
 * Degrading to a structural stand-in would silently drop `row.getValue()` and the rest from a
 * documented API, which is the trap `row-actions.ts` already fell into. And the members that are
 * over-claimed are real `Row` members whenever the feature is registered; what a delete prompt
 * actually reaches for — `row.original`, `row.getValue()` — is on `Row_Core` either way.
 *
 * `TData & object` rather than `TData`: v9's `RowData` is `Record<string, any> | Array<any>`, and
 * `TData` is unconstrained here because {@link ConfirmationConfig} defaults it to `unknown`. The
 * intersection adds nothing for any real row type — rows are objects — and is what lets the alias
 * name `Row` at all.
 */
type PublicRow<TData> = Row<TableFeatures, TData & object>

/**
 * Confirmation copy for deleting one row.
 *
 * Generic over the row for the same reason {@link DeletingContext} is: the prompt worth writing
 * names the thing being deleted — `Delete "${row.original.name}"?` — and with `Row<unknown>` the
 * ordinary case opened with a cast.
 */
export type ConfirmationConfig<TData = unknown> = FeatureToggle & {
	title?: string
	description?: string | ((row: PublicRow<TData>) => string)
}

/**
 * Confirmation copy for a bulk delete. The description receives matching row instances
 * and every staged ID, including IDs whose rows are unavailable.
 */
export type BulkConfirmationConfig<TData = unknown> = FeatureToggle & {
	title?: string
	description?: string | ((rows: PublicRow<TData>[], rowIds: readonly string[]) => string)
}

/**
 * Context passed to {@link DeletingConfig.onDelete}.
 *
 * @typeParam TData - row data type
 */
export type DeletingContext<TData> = {
	/** ID of the row being deleted (TanStack row.id). */
	rowId: string
	/** Full TanStack row instance — access `row.original`, `row.getValue()`, etc. */
	row: PublicRow<TData>
	/** Aborted when the user cancels deletion via deleting.cancel() or the table unmounts. */
	signal: AbortSignal
}

/**
 * Context passed to {@link BulkDeletingConfig.onDelete}.
 *
 * @typeParam TData - row data type
 */
export type BulkDeletingContext<TData> = {
	/** IDs of every selected row, in selection order. */
	rowIds: string[]
	/** Matching row instances in the current row model. Some target IDs can lack a row. */
	rows: PublicRow<TData>[]
	/** Available originals keyed by target ID, when selection.keepRows is enabled. */
	originalRows?: OriginalRows<TData>
	/** Aborted when the user cancels the staged bulk delete, or the table unmounts. */
	signal: AbortSignal
}

/**
 * Deleting the selected rows at once.
 *
 * Lives here, under `deleting`, rather than on the selection bar that happens to render the
 * button: bulk delete is the delete feature operating on more than one row, and its handler and
 * its prompt belong next to the per-row ones. It used to sit on `selection.bar`, so a grid
 * that had configured `deleting` got no bulk affordance until it repeated the handler and the
 * confirmation copy under a presentational option.
 */
type BulkDeletingPresentation<TData> = FeatureToggle & {
	/**
	 * Prompt before deleting. `true` uses count-aware default copy;
	 * {@link BulkConfirmationConfig} overrides it. Independent of
	 * {@link DeletingConfig.confirmation} — deleting twelve rows at once may deserve a prompt
	 * where deleting one does not.
	 */
	confirmation?: boolean | BulkConfirmationConfig<TData>
}

/** Immediate bulk mode requires exactly one bulk handler; single-row fallback is not supported. */
export type BulkDeletingConfig<TData> = BulkDeletingPresentation<TData> & {
	onDelete: (ctx: BulkDeletingContext<TData>) => void | Promise<void>
}

/** Batch mode may configure confirmation without providing an immediate write handler. */
export type StagedBulkDeletingConfig<TData> = BulkDeletingPresentation<TData> & { onDelete?: never }

type DeletingPresentation<TData> = FeatureToggle & {
	/** Prompt before deleting one row. `true` uses default copy. */
	confirmation?: boolean | ConfirmationConfig<TData>
}

/** Delete strategies are mutually exclusive so an immediate handler cannot silently be ignored. */
export type DeletingConfig<TData> = DeletingPresentation<TData> &
	(
		| {
				/** Stage successful deletes into the batch write set. Requires `batch.onApply`. */
				batch: true
				onDelete?: never
				bulk?: boolean | StagedBulkDeletingConfig<TData>
		  }
		| {
				batch?: false
				onDelete?: (ctx: DeletingContext<TData>) => void | Promise<void>
				bulk?: false | BulkDeletingConfig<TData>
		  }
	)

/** Read enabled bulk settings, rejecting a missing executor without changing the config. */
export function getBulkDeletingConfig<TData>(
	config: DeletingConfig<TData> | undefined,
): BulkDeletingConfig<TData> | StagedBulkDeletingConfig<TData> | undefined {
	if (!config || !isFeatureEnabled(config.bulk)) return undefined
	if (config.batch) return typeof config.bulk === 'object' ? config.bulk : {}
	const bulk = featureConfig(config.bulk)
	if (typeof bulk?.onDelete !== 'function') {
		throw new Error(
			'[data-grid] Bulk deletion requires deleting.bulk.onDelete; single-row onDelete is not a bulk executor.',
		)
	}
	return bulk
}

/** Reject invalid bulk configuration early, without changing the supplied settings. */
export function validateBulkDeletingConfig<TData>(config: DeletingConfig<TData> | undefined): void {
	getBulkDeletingConfig(config)
}

/**
 * Deleting's state slice, held in `state.deleting`.
 *
 * One named slice, like {@link EditingState} and {@link CreatingState} — the three write
 * features now hold their state the same way they expose their API. It was two flat keys on
 * `TableState`, `pendingDeleteRowId` and `pendingBulkDelete`, so subscribing to "is a delete
 * awaiting confirmation" meant knowing two names, neither of which was the feature's.
 *
 * The fields are transient: the feature hard-resets them at construction, which is why
 * `deleting` is one of the slices {@link InitialTableState} forbids seeding.
 */
export type DeletingState = {
	/** Id of the row whose confirmation is staged, or `null`. */
	pendingRowId: string | null
	/** True while a bulk (selection-bar) delete is staged awaiting confirmation. */
	pendingBulk: boolean
	/** Exact targets staged for bulk confirmation. */
	pendingBulkIds?: readonly string[] | undefined
	/** Rows with a delete request in flight. */
	pendingIds?: readonly string[] | undefined
	/** The latest delete failure, cleared on the next attempt or cancellation. */
	failure?: { error: unknown } | undefined
}

/**
 * The bulk half of {@link DeletingApi}, reached as `table.deleting.bulk`.
 *
 * Its own object rather than four `*Bulk*` methods beside the per-row four: the two halves take
 * different arguments and are gated by different options, and nesting keeps `request` / `confirm`
 * / `cancel` spelled the same on both.
 */
export type BulkDeletingApi = {
	/** Delete the specified IDs in one call to the bulk handler. */
	delete: (rowIds: string[]) => Promise<void>
	/** Delete the current selection, staging a confirmation first when one is configured. */
	request: () => void
	/** Run the staged bulk delete. */
	confirm: () => Promise<void>
	/** Close the staged confirmation. */
	dismiss: () => void
	/** Drop the staged bulk delete without running it. */
	cancel: () => void
}

/**
 * Everything deleting can be told to do, reached as `table.deleting`.
 *
 * A namespace, like `table.creating`, `table.editing` and `table.draft` — the three write
 * features now read the same way. It replaces eight flat methods on the table root
 * (`requestDeleteRow`, `confirmBulkDelete`, … — now gone), which spelled one concept in two vocabularies
 * and put eight names into the completion list for `table.`.
 */
export type DeletingApi = {
	/** Delete one row now, skipping any confirmation. */
	delete: (rowId: string) => Promise<void>
	/** Delete one row, staging a confirmation first when one is configured. */
	request: (rowId: string) => void
	/** Run the staged per-row delete. */
	confirm: () => Promise<void>
	/** Close the staged confirmation. */
	dismiss: () => void
	/** Drop the staged per-row delete without running it. */
	cancel: () => void
	/** Deleting the current selection in one gesture. */
	bulk: BulkDeletingApi
	/** The current {@link DeletingState}. Sibling of `table.editing.getState()` / `table.creating.getState()`. */
	getState: () => DeletingState
}

type DeleteKind = 'single' | 'bulk'
type DeleteWork = {
	kind: DeleteKind
	scope: string | undefined
	ids: readonly string[]
	controller: AbortController
	completion: Promise<void>
}
export type DeletingAbortBox = { active: Set<DeleteWork>; bulkScope?: string | undefined }

declare module '@tanstack/table-core' {
	// Declaration merging needs interfaces; these are the shapes upstream declares as such.
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface Plugins {
		deletingFeature: TableFeature
	}

	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface TableState_FeatureMap {
		deletingFeature: { deleting: DeletingState }
	}

	// `TableState_FeatureMap` feeds `TableState<TFeatures>` only; `TableState_All` is what feature
	// internals — and `SliceKey` in `../../feature-state` — read through. A feature that augments
	// only the first cannot name its own slice at `readOwnSlice(table, 'deleting')`.
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface TableState_All {
		deleting?: DeletingState
	}

	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions, @typescript-eslint/no-unused-vars
	interface TableOptions_FeatureMap<TFeatures extends TableFeatures, TData extends RowData> {
		deletingFeature: { deleting?: DeletingConfig<TData> }
	}

	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions, @typescript-eslint/no-unused-vars
	interface Table_FeatureMap<TFeatures extends TableFeatures, TData extends RowData> {
		deletingFeature: {
			/** The whole delete flow — per-row and bulk, staged or immediate. */
			deleting: DeletingApi
			/** Internal. The in-flight delete controller. See {@link DeletingAbortBox}. */
			_deletingAbort: DeletingAbortBox
			_disposeDeleting: () => void
			_bulkTargets: (ids: readonly string[]) => string[]
		}
	}
}

/**
 * The idle state — nothing staged — which `getInitialState` seeds and `table.reset()` restores.
 *
 * **Frozen, and the freeze is defensive rather than load-bearing.** Stated plainly because the
 * twins' doc comments say the opposite about theirs, and the difference is real:
 *
 * - `creating` and `editing` write `{ ...INITIAL_STATE }` into the slice at `cancel` / `commit`,
 *   a *shallow* copy, so the nested `values` and `errors` a closed form holds are the constant's
 *   own objects, shared across every table in the process. That is why their freeze has to reach
 *   two levels, and why they have a test that fails without it.
 * - `deleting` has neither half of that. `DeletingState` is two primitives, so there is nothing
 *   nested to alias; and nothing writes the whole constant at runtime — every write is a field
 *   patch through {@link writeDeleting}. The seed does not escape either: `constructTable`
 *   deep-clones `initialState` (`cloneState`, `dist/utils.js:15`), so no table ever holds this
 *   object. **Verified, not assumed** — the first version of the test below asserted two tables
 *   shared the seed and failed.
 *
 * So the freeze cannot be falsified from outside this module today, and no test pretends to. It is
 * kept for one reason that will outlive that: the three write features declare their closed state
 * identically, and if a nested field is ever added here the freeze is already in place where the
 * twins' comments say it belongs. The case below pins what *is* observable — each table's slice is
 * its own, and every write replaces it.
 */
const INITIAL_STATE: DeletingState = Object.freeze({
	pendingRowId: null,
	pendingBulk: false,
})

/**
 * A table, as this feature's free functions see it.
 *
 * Every helper below takes it as its first argument rather than closing over one — the shape
 * `editing` and `creating` established, and what lets `initTableInstanceData` hand the table in
 * rather than have the API object capture it from a `createTable` closure that no longer exists
 * in v9.
 *
 * `getRowModel` is spelled structurally because `AnyTable` deliberately carries only the two atom
 * bags; the **row** type is the real `Row`, which this feature can name now that nothing redeclares
 * it at v8 arity. Note that `Row<TableFeatures, RowData>` is the **widest** row — see
 * {@link PublicRow} — so it over-claims members here just as it does there. That is safe only
 * because the helpers below read exactly one thing off a row, `r.id`, which is on `Row_Core` and
 * present whatever the feature set is; every other use hands the row straight to the consumer's
 * callback. **A feature member called on one of these rows would compile and then throw at
 * runtime on a table that does not register the owning feature** — so if this file ever needs
 * more than `id`, narrow the type here rather than reaching for it.
 */
type DeletingTable = AnyTable & {
	_reactivity: { batch: (fn: () => void) => void }
	getRowModel: () => { rows: Row<TableFeatures, RowData>[] }
}

/**
 * The feature's own option, read off a table whose `TFeatures` is unresolved.
 *
 * `table.options` is `TableOptions<TFeatures, TData>`, assembled from `TableOptions_FeatureMap`
 * by feature key, so a key this feature merged in is not provable inside the feature itself.
 * Upstream's custom-feature skill reads its own option the same way. This survived the removal of
 * the v8 `declare module` blocks unchanged, as it was expected to: it is a property of feature
 * code, not of the shadowing those blocks did.
 */
const deletingOption = (table: { readonly options: object }): DeletingConfig<RowData> | undefined =>
	((gridWriteContext(table)?.options ?? table.options) as { deleting?: DeletingConfig<RowData> }).deleting

/**
 * The table's abort box, read off a table whose `TFeatures` is unresolved.
 *
 * Same reason as {@link deletingOption}: `Table_FeatureMap` contributes `_deletingAbort` only when
 * `deletingFeature` is provably in `TFeatures`, which it is not from inside the feature. The
 * **write** side needs no cast — `assignTableInstanceData` checks the member names against the
 * declaration above.
 */
const abortBox = (table: AnyTable): DeletingAbortBox =>
	(table as unknown as { _deletingAbort: DeletingAbortBox })._deletingAbort

/** The current slice. `deleting` is this feature's own, so the read is not optional. */
function readDeleting(table: AnyTable): DeletingState {
	return readOwnSlice(table, 'deleting')
}

/**
 * Merge a patch into the slice — the one writer of `deleting`.
 *
 * `writeOwnSlice`, not `table.setState`: the write now touches one slice instead of rebuilding the
 * whole `TableState`, so a subscriber to another slice is not woken by staging a confirmation.
 */
function writeDeleting(table: AnyTable, patch: Partial<DeletingState>): void {
	writeOwnSlice(table, 'deleting', (prev) => ({ ...prev, ...patch }))
}

function publishPending(table: AnyTable): void {
	const scope = gridWriteContext(table)?.scope
	const ids = [...abortBox(table).active].filter((work) => work.scope === scope).flatMap((work) => work.ids)
	if (ids.length || readDeleting(table).pendingIds) writeDeleting(table, { pendingIds: ids.length ? ids : undefined })
}

function cancelDeletes(table: AnyTable, kind?: DeleteKind): void {
	const { active } = abortBox(table)
	for (const work of active) {
		if (kind === undefined || work.kind === kind) {
			if (kind === undefined) active.delete(work)
			work.controller.abort()
		}
	}
}

/** Ids of the currently selected rows, in the order TanStack holds them. */
function selectedRowIds(table: AnyTable): string[] {
	return selectedIds(readForeignSlice(table, 'rowSelection'))
}

/**
 * Drop ids from the selection. Run after a bulk delete: leaving deleted rows selected means a
 * selection bar counting rows that no longer exist, and every consumer clearing it by hand from
 * its own handler.
 *
 * **`writeForeignSlice`, and this is the module's first real caller.** `rowSelection` is not this
 * feature's slice: `rowSelectionFeature` may be absent (then the write must no-op rather than
 * throw), and when it is present the consumer may own the atom through `options.atoms.rowSelection`
 * (then `baseAtoms.rowSelection` is the wrong target and a write aimed at it would go nowhere,
 * silently). `writeOwnSlice` gets the first of those wrong and a hand-written `baseAtoms` write
 * gets the second.
 *
 * This is also the only slice this feature writes that is not its own, and it is never written in
 * the same synchronous gesture as `deleting`: `bulk.confirm` clears `pendingBulk` and *then*
 * awaits the handler, so the two writes are already separated by a microtask — under v8 they were
 * two separate `table.setState` calls for the same reason. Nothing here needs `batch`.
 */
function deselect(table: AnyTable, rowIds: string[]): void {
	if (rowIds.length === 0) return
	const removed = new Set(rowIds)
	writeForeignSlice(table, 'rowSelection', (prev: RowSelectionState): RowSelectionState =>
		Object.fromEntries(Object.entries(prev).filter(([id]) => !removed.has(id))),
	)
}

function runDelete(
	table: DeletingTable,
	kind: DeleteKind,
	ids: readonly string[],
	execute: (signal: AbortSignal) => void | Promise<void>,
	onSuccess?: () => void,
): Promise<void> {
	const { active } = abortBox(table)
	const scope = gridWriteContext(table)?.scope
	for (const work of active) {
		if (work.scope !== scope) continue
		if (!ids.some((id) => work.ids.includes(id))) continue
		if (ids.every((id) => work.ids.includes(id))) return work.completion
		return Promise.reject(new Error('Some selected rows are already being deleted.'))
	}
	let resolve!: () => void
	let reject!: (error: unknown) => void
	const completion = new Promise<void>((yes, no) => {
		resolve = yes
		reject = no
	})
	const controller = new AbortController()
	const finish = batchInternalsOf(table)?.lockDeletes([...ids])
	const work = { kind, scope, ids, controller, completion }
	active.add(work)
	const { signal } = controller
	if (readDeleting(table).failure) writeDeleting(table, { failure: undefined })
	publishPending(table)
	async function run() {
		try {
			if (!signal.aborted) await execute(signal)
			if (!signal.aborted && gridWriteContext(table)?.scope === scope) {
				finish?.(true)
				onSuccess?.()
			}
			resolve()
		} catch (error) {
			if (!signal.aborted && gridWriteContext(table)?.scope === scope) writeDeleting(table, { failure: { error } })
			reject(error)
		} finally {
			finish?.(false)
			if (active.delete(work)) publishPending(table)
		}
	}
	void run()
	return completion
}

function available(table: AnyTable, id: string) {
	const edit = readForeignSlice(table, 'editing')
	return edit?.rowId !== id && !batchInternalsOf(table)?.isLocked(id)
}
// Immediate handlers accept off-page IDs. Staging also needs the original record.
function bulkTargets(table: DeletingTable, ids: readonly string[]) {
	const unique = [...new Set(ids)]
	const options = gridWriteContext(table)?.options ?? table.options
	if (!('batch' in options && options.batch)) return unique
	const rows = new Map(gridActionRows(table).map((row) => [row.id, row]))
	const retained = keepsSelectedRows(options) ? readForeignSlice(table, 'rowSelectionData') : undefined
	const staged = deletingOption(table)?.batch
	return unique.filter((id) => {
		if (id.startsWith('__ez_batch_created_') || !available(table, id)) return false
		const row = rows.get(id)
		if (row) return !(typeof row.getIsGrouped === 'function' && row.getIsGrouped())
		return !staged || Boolean(retained && Object.hasOwn(retained, id))
	})
}
function stage(table: DeletingTable, rows: { rowId: string; row: RowData }[]) {
	const batch = batchInternalsOf(table)
	if (!batch) throw new Error('Staged deletion requires batchFeature')
	table._reactivity.batch(() => {
		batch.stageDeletes(rows)
		deselect(
			table,
			rows.map((r) => r.rowId),
		)
	})
}
async function deleteRow(table: DeletingTable, rowId: string): Promise<void> {
	const config = deletingOption(table)
	if (!config) return
	const row = gridActionRows(table).find((r) => r.id === rowId)
	if (!row) return
	if (!available(table, rowId) || (typeof row.getIsGrouped === 'function' && row.getIsGrouped())) return
	if (config.batch) {
		stage(table, [{ rowId, row: row.original }])
		return
	}
	const remove = config.onDelete
	if (!remove) throw new Error('Missing deleting.onDelete')
	await runDelete(
		table,
		'single',
		[rowId],
		(signal) => remove({ rowId, row, signal }),
		() => {
			deselect(table, [rowId])
		},
	)
}

async function deleteRows(table: DeletingTable, rowIds: readonly string[]): Promise<void> {
	if (rowIds.length === 0 || gridWriteContext(table)?.selectionReady === false) return
	const config = deletingOption(table)
	if (!config) return
	const bulk = getBulkDeletingConfig(config)
	if (!bulk) return
	const ids = bulkTargets(table, rowIds)
	if (!ids.length) return
	const byId = new Map(gridActionRows(table).map((row) => [row.id, row]))
	const rows = ids.flatMap((id) => {
		const row = byId.get(id)
		return row === undefined ? [] : [row]
	})
	const retain = keepsSelectedRows(gridWriteContext(table)?.options ?? table.options)
	const originals = retain ? readForeignSlice(table, 'rowSelectionData') : undefined
	const originalRows =
		originals === undefined ? undefined : (originalRowsForIds(originals, ids) as OriginalRows<RowData>)
	if (config.batch) {
		stage(
			table,
			ids.flatMap((rowId) => {
				const row =
					byId.get(rowId)?.original ??
					(originalRows && Object.hasOwn(originalRows, rowId) ? originalRows[rowId] : undefined)
				return row ? [{ rowId, row }] : []
			}),
		)
		return
	}
	const remove = bulk.onDelete
	if (!remove) throw new Error('Missing deleting.bulk.onDelete')
	await runDelete(
		table,
		'bulk',
		ids,
		(signal) =>
			remove({
				rowIds: [...ids],
				rows,
				signal,
				...(originalRows === undefined ? {} : { originalRows }),
			}),
		() => {
			deselect(table, ids)
		},
	)
}

/** The one table member this feature installs — a namespace object, not a method. */
function createDeletingApi(table: DeletingTable): DeletingApi {
	return {
		delete: (rowId) => deleteRow(table, rowId),

		request: (rowId) => {
			if (readDeleting(table).pendingIds?.includes(rowId)) return
			const config = deletingOption(table)
			if (!config) return
			if (isFeatureEnabled(config.confirmation)) {
				writeDeleting(table, { pendingRowId: rowId })
			} else {
				void deleteRow(table, rowId).catch(() => undefined)
			}
		},

		confirm: async () => {
			const { pendingRowId } = readDeleting(table)
			if (!pendingRowId) return
			writeDeleting(table, { pendingRowId: null })
			await deleteRow(table, pendingRowId)
		},

		dismiss: () => {
			writeDeleting(table, { pendingRowId: null })
		},

		cancel: () => {
			cancelDeletes(table, 'single')
			publishPending(table)
			writeDeleting(table, { pendingRowId: null, ...(readDeleting(table).failure ? { failure: undefined } : {}) })
		},

		bulk: {
			delete: (rowIds) => deleteRows(table, rowIds),

			request: () => {
				if (gridWriteContext(table)?.selectionReady === false) return
				const config = deletingOption(table)
				const bulk = getBulkDeletingConfig(config)
				if (!bulk) return
				const ids = bulkTargets(table, selectedRowIds(table))
				if (
					ids.length === 0 ||
					readDeleting(table).pendingBulk ||
					readDeleting(table).pendingIds?.some((id) => ids.includes(id))
				)
					return
				if (isFeatureEnabled(bulk.confirmation)) {
					abortBox(table).bulkScope = gridWriteContext(table)?.scope
					writeDeleting(table, { pendingBulk: true, pendingBulkIds: ids })
					return
				}
				void deleteRows(table, ids).catch(() => undefined)
			},

			confirm: async () => {
				const { pendingBulkIds } = readDeleting(table)
				const scope = abortBox(table).bulkScope
				if (pendingBulkIds === undefined) return
				writeDeleting(table, { pendingBulk: false, pendingBulkIds: undefined })
				const context = gridWriteContext(table)
				if (context?.selectionReady === false || scope !== context?.scope) return
				await deleteRows(table, pendingBulkIds)
			},

			dismiss: () => {
				writeDeleting(table, { pendingBulk: false, pendingBulkIds: undefined })
			},

			cancel: () => {
				cancelDeletes(table, 'bulk')
				publishPending(table)
				writeDeleting(table, {
					pendingBulk: false,
					pendingBulkIds: undefined,
					...(readDeleting(table).failure ? { failure: undefined } : {}),
				})
			},
		},

		getState: () => readDeleting(table),
	}
}

/**
 * Deleting rows, as a v9 table feature.
 *
 * Owns the `deleting` slice — transient staged-confirmation state, never seeded from
 * `initialState` — and installs one namespace object, `table.deleting`.
 *
 * `deleting` goes in through `initTableInstanceData` rather than `constructTableAPIs`: it is a
 * namespace **object**, and `assignTableAPIs` installs one function per key, so it cannot express
 * `table.deleting.bulk.confirm`. `_deletingAbort` belongs there for the other reason the hook
 * exists — it is mutable per-table data.
 *
 * Nothing is installed on the row prototype: a staged delete is a property of the table, not of a
 * row, so there is no `assignRowPrototype` here.
 */
export const deletingFeature: TableFeature = {
	// `deleting` last, not `initialState` last as most features spread it: this slice is transient
	// staged-confirmation state and is hard-reset at construction, the rule `editing` and
	// `creating` follow. `TableConfig` forbids seeding it, so there is nothing to preserve.
	getInitialState: (initialState) => ({
		...initialState,
		deleting: { ...INITIAL_STATE },
	}),

	initTableInstanceData: (table) => {
		// Not a hand-written cast: `assignTableInstanceData` checks both member names against the
		// `Table_FeatureMap` entry above, so a misspelled one cannot install silently.
		assignTableInstanceData('deletingFeature', table, {
			// The one cast. The hook is handed a `Table<TFeatures, TData>` whose rows are
			// `Row<TFeatures, TData>`; this feature cannot name `TFeatures`, so it works in
			// `Row<TableFeatures, RowData>`, and `Row` is invariant in both parameters, so the two
			// do not convert. The objects are the same rows at runtime — but the cast **widens**
			// the row's claimed type rather than merely restating it (see {@link DeletingTable}),
			// so it is sound only while the helpers read nothing but `id`.
			//
			// Preferred over a structural `{ id: string }` stand-in, which would have compiled with
			// no cast at all and silently stopped matching if `Row` ever lost `id` — but that is a
			// trade, not a free win: the stand-in would have been the narrower, more honest
			// internal type. The real `Row` wins because it keeps one vocabulary between this file
			// and the public context types, and because the widening is confined to this one line.
			deleting: createDeletingApi(table as unknown as DeletingTable),
			_deletingAbort: { active: new Set() },
			_disposeDeleting: () => {
				cancelDeletes(table)
			},
			_bulkTargets: (ids) => bulkTargets(table as unknown as DeletingTable, ids),
		})
	},

	// Runs after `table.reset()` has restored internally owned atoms, so this does **only** the
	// part state restoration cannot: tearing down the in-flight controller, so a late `onDelete`
	// resolution writes nothing. Clearing the staged confirmation is already done by then —
	// `table_reset` writes every key of `table.initialState` back through `baseAtoms` in one batch,
	// and this feature's `getInitialState` put `deleting: INITIAL_STATE` in that snapshot. Do not
	// clear the slice here as well: it would write an atom the reset pass already wrote, outside
	// its batch.
	//
	// Behaviour v8 did not have — the controller lived in a closure with no reset hook to reach it.
	resetTableInstanceData: (table) => {
		cancelDeletes(table)
	},
}
