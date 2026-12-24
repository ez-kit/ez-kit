import { assignTableInstanceData, readForeignSlice, readOwnSlice, writeOwnSlice } from '../../feature-state'
import { captureWritableFieldMapping } from '../form-fields'

import type { AnyTable } from '../../feature-state'
import type { FormFieldColumn } from '../form-fields'
import type { RowData, TableFeature, TableFeatures } from '@tanstack/table-core'

export type BatchChanges<T extends object> = {
	created: { tempId: string; values: Partial<T> }[]
	updated: { rowId: string; row: T; values: Partial<T> }[]
	deleted: { rowId: string; row: T }[]
}
export type BatchConfig<T extends object> = {
	onApply: (input: BatchChanges<T> & { signal: AbortSignal }) => void | Promise<void>
}
export type BatchState<T extends object = RowData> = {
	created: Record<string, { tempId: string; values: Partial<T> }>
	updated: Record<string, { rowId: string; row: T; values: Partial<T>; baseline: Partial<T>; order: number }>
	deleted: Record<string, { rowId: string; row: T; order: number; previous?: BatchState<T>['updated'][string] }>
	isApplying: boolean
}
export type BatchApi<T extends object = RowData> = {
	get: () => BatchChanges<T>
	getRowValues: (id: string) => Partial<T> | undefined
	getRowStatus: (id: string) => 'created' | 'updated' | 'deleted' | 'clean'
	isCellChanged: (id: string, columnId: string) => boolean
	getCellValue: (id: string, columnId: string) => unknown
	getPendingCount: () => number
	isApplying: () => boolean
	canApply: () => boolean
	apply: () => Promise<void>
	reset: () => void
	resetRow: (id: string) => void
	restoreRow: (id: string) => void
	editCreated: (tempId: string) => void
	isDirty: () => boolean
}

/** Instance coordination between CRUD features. Never included in table.batch. */
export type BatchInternals<T extends object = RowData> = {
	readonly generation: number
	hasIncompatibleFields: () => boolean
	canEditCreated: (id: string) => boolean
	canRemoveCreated: (id: string) => boolean
	stageCreated: (values: Partial<T>, tempId?: string) => string
	stageUpdated: (rowId: string, row: T, values: Partial<T>) => void
	stageDeletes: (rows: { rowId: string; row: T }[]) => void
	lockDeletes: (ids: string[]) => (success: boolean) => void
	isLocked: (id: string) => boolean
}
declare module '@tanstack/table-core' {
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface Plugins {
		batchFeature: TableFeature
	}
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface TableState_FeatureMap {
		batchFeature: { batch: BatchState }
	}
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
	interface TableState_All {
		batch?: BatchState
	}
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions, @typescript-eslint/no-unused-vars
	interface TableOptions_FeatureMap<TFeatures extends TableFeatures, TData extends RowData> {
		batchFeature: { batch?: BatchConfig<TData> }
	}
	// eslint-disable-next-line @typescript-eslint/consistent-type-definitions, @typescript-eslint/no-unused-vars
	interface Table_FeatureMap<TFeatures extends TableFeatures, TData extends RowData> {
		batchFeature: {
			batch: BatchApi<TData>
			_batch: Pick<
				BatchInternals<TData>,
				'generation' | 'hasIncompatibleFields' | 'canEditCreated' | 'canRemoveCreated' | 'isLocked'
			>
			_disposeBatch: () => void
		}
	}
}
type Source = { original: RowData; index: number }
type BatchTable = AnyTable & {
	getAllLeafColumns: () => FormFieldColumn[]
	getCoreRowModel: () => { rowsById: Record<string, Source> }
	getColumn: (
		id: string,
	) => { accessorFn?: (row: RowData, index: number) => unknown; columnDef: { accessorKey?: string } } | undefined
}
type Extras = {
	creating?: { start: (id: string) => void; cancel: () => void }
	_editingAbort?: { commit?: Promise<{ ok: boolean }> }
}
const empty = (): BatchState => ({ created: {}, updated: {}, deleted: {}, isApplying: false })
const own = <V>(r: Record<string, V>, k: string): V | undefined => (Object.hasOwn(r, k) ? r[k] : undefined)
function without<V>(r: Record<string, V>, keys: Iterable<string>): Record<string, V> {
	const out = { ...r }
	for (const k of keys) Reflect.deleteProperty(out, k)
	return out
}
function byOrder(a: { order: number }, b: { order: number }) {
	return a.order - b.order
}
function install(table: BatchTable) {
	const read = () => readOwnSlice(table, 'batch')
	const write = (fn: (s: BatchState) => BatchState) => {
		writeOwnSlice(table, 'batch', fn)
	}
	const extras = table as Extras
	const options = () =>
		table.options as { batch?: BatchConfig<RowData>; creating?: { mode?: string; batch?: boolean }; getRowId?: unknown }
	let counter = 0
	let counted: BatchState | undefined
	let count = 0
	let submitted = new Set<string>()
	const deleting = new Set<string>()
	let controller: AbortController | undefined
	let pending: Promise<void> | undefined
	let generation = 0
	const projections = new WeakMap<object, { source: RowData; row: RowData }>()
	const dispose = () => {
		generation++
		controller?.abort()
		controller = undefined
		pending = undefined
		submitted.clear()
		deleting.clear()
	}
	const get = (): BatchChanges<RowData> => {
		const s = read()
		return {
			created: Object.values(s.created).map(({ tempId, values }) => ({ tempId, values: { ...(values as object) } })),
			updated: Object.values(s.updated)
				.sort(byOrder)
				.map(({ rowId, row, values }) => ({ rowId, row, values: { ...(values as object) } })),
			deleted: Object.values(s.deleted)
				.sort(byOrder)
				.map(({ rowId, row }) => ({ rowId, row })),
		}
	}
	const assertConfigured = () => {
		if (typeof options().batch?.onApply !== 'function' || typeof options().getRowId !== 'function')
			throw new Error('Staging requires batch.onApply and getRowId')
	}
	function creatingBusy() {
		const form = readForeignSlice(table, 'creating')
		if (!form) return false
		if (form.tempId !== undefined || form.commitStatus !== 'idle') return true
		if (options().creating?.mode !== 'pin-row') return form.isOpen
		return Object.keys({ ...form.initialValues, ...form.values }).some(
			(k) => !Object.is(form.values[k], form.initialValues[k]),
		)
	}
	// Only keys backed by a form column need that column to remain writable.
	// Application defaults with no editor (e.g. tenantId) are valid passthrough values.
	const createFields = new WeakMap<object, string[]>()
	const writable = (mode: 'creating' | 'editing') =>
		new Set(captureWritableFieldMapping(table.getAllLeafColumns(), mode).writable.values())
	let checked:
		| {
				columns: FormFieldColumn[]
				created: BatchState['created']
				updated: BatchState['updated']
				incompatible: boolean
		  }
		| undefined
	function hasIncompatibleFields() {
		const { created, updated } = read()
		const columns = table.getAllLeafColumns()
		if (checked?.columns === columns && checked.created === created && checked.updated === updated)
			return checked.incompatible
		const create = writable('creating')
		const edit = writable('editing')
		const incompatible =
			Object.values(created).some(({ values }) => createFields.get(values)?.some((key) => !create.has(key))) ||
			Object.values(updated).some(({ values }) => Object.keys(values).some((key) => !edit.has(key)))
		checked = { columns, created, updated, incompatible }
		return incompatible
	}
	function blocked() {
		const edit = readForeignSlice(table, 'editing')
		return (
			creatingBusy() ||
			Boolean(edit?.rowId && !(edit.cellId && extras._editingAbort?.commit)) ||
			Array.from(deleting).some((id) => api.getRowStatus(id) !== 'clean')
		)
	}
	const clear = (ids: Set<string>) => {
		write((s) => ({
			...s,
			created: without(s.created, ids),
			updated: without(s.updated, ids),
			deleted: without(s.deleted, ids),
		}))
	}
	function reserveChanges() {
		const snapshot = get()
		submitted = new Set([
			...snapshot.created.map((x) => x.tempId),
			...snapshot.updated.map((x) => x.rowId),
			...snapshot.deleted.map((x) => x.rowId),
		])
		return snapshot
	}
	function apply(): Promise<void> {
		if (pending) return pending
		const commit = readForeignSlice(table, 'editing')?.cellId ? extras._editingAbort?.commit : undefined
		if (!commit && !api.isDirty()) return Promise.resolve()
		if (blocked()) return Promise.reject(new Error('Finish the active operation before applying changes'))
		const current = new AbortController()
		controller = current
		// Freeze ordinary submissions before returning to the caller. A committing cell
		// must finish validation and stage its patch before its snapshot can be taken.
		const reserved = commit ? undefined : reserveChanges()
		const submit = async () => {
			if (commit && !(await commit).ok) throw new Error('Cell commit failed')
			if (current.signal.aborted || !api.isDirty()) return
			if (hasIncompatibleFields()) throw new Error('Pending fields are no longer writable')
			if (commit && blocked()) throw new Error('Finish the active operation before applying changes')
			const handler = options().batch?.onApply
			if (!handler) throw new Error('Batch apply requires batch.onApply')
			const snapshot = reserved ?? reserveChanges()
			await handler({ ...snapshot, signal: current.signal })
			if (controller === current) clear(submitted)
		}
		pending = Promise.resolve()
			.then(submit)
			.finally(() => {
				if (current.signal.aborted) return
				submitted.clear()
				pending = undefined
				controller = undefined
				write((s) => ({ ...s, isApplying: false }))
			})
		const request = pending
		write((s) => ({ ...s, isApplying: true }))
		return request
	}
	const api: BatchApi = {
		get,
		apply,
		getRowValues(id) {
			const s = read(),
				created = own(s.created, id)
			if (created) return created.values
			const update = own(s.updated, id)
			const source = own(table.getCoreRowModel().rowsById, id)?.original
			if (!update) return source ?? own(s.deleted, id)?.row
			const base = source ?? update.row
			const cached = projections.get(update)
			if (cached?.source === base) return cached.row
			const row = { ...(base as object), ...(update.values as object) }
			projections.set(update, { source: base, row })
			return row
		},
		getRowStatus: (id) =>
			own(read().created, id)
				? 'created'
				: own(read().updated, id)
					? 'updated'
					: own(read().deleted, id)
						? 'deleted'
						: 'clean',
		isCellChanged(id, columnId) {
			const key = table.getColumn(columnId)?.columnDef.accessorKey
			return !!key && Object.hasOwn(own(read().updated, id)?.values ?? own(read().created, id)?.values ?? {}, key)
		},
		getCellValue(id, columnId) {
			const col = table.getColumn(columnId)
			const draft = own(read().created, id)
			if (draft)
				return col?.columnDef.accessorKey
					? own<unknown>(draft.values as Record<string, unknown>, col.columnDef.accessorKey)
					: undefined
			const row = api.getRowValues(id)
			return row && col?.accessorFn?.(row as RowData, own(table.getCoreRowModel().rowsById, id)?.index ?? 0)
		},
		getPendingCount: () => {
			const s = read()
			if (s !== counted) {
				counted = s
				count = Object.keys(s.created).length + Object.keys(s.updated).length + Object.keys(s.deleted).length
			}
			return count
		},
		isDirty: () => api.getPendingCount() > 0,
		isApplying: () => read().isApplying,
		canApply: () => !pending && api.isDirty() && !blocked() && !hasIncompatibleFields(),
		reset: () => {
			if (!pending) {
				if (readForeignSlice(table, 'creating')?.tempId) extras.creating?.cancel()
				write(empty)
			}
		},
		resetRow: (id) => {
			if (own(read().created, id) ? internal.canRemoveCreated(id) : !submitted.has(id)) clear(new Set([id]))
		},
		restoreRow(id) {
			if (submitted.has(id)) return
			write((s) => {
				const d = own(s.deleted, id)
				return d
					? {
							...s,
							deleted: without(s.deleted, [id]),
							updated: d.previous ? { ...s.updated, [id]: d.previous } : s.updated,
						}
					: s
			})
		},
		editCreated(id) {
			if (!internal.canEditCreated(id) || !extras.creating) throw new Error('Draft unavailable')
			extras.creating.start(id)
		},
	}
	const internal: BatchInternals = {
		get generation() {
			return generation
		},
		hasIncompatibleFields,
		canEditCreated: (id) =>
			Boolean(
				own(read().created, id) &&
				!hasIncompatibleFields() &&
				options().creating &&
				extras.creating &&
				!internal.isLocked(id) &&
				!creatingBusy(),
			),
		canRemoveCreated: (id) =>
			Boolean(own(read().created, id) && !submitted.has(id) && readForeignSlice(table, 'creating')?.tempId !== id),
		stageCreated(values, id) {
			assertConfigured()
			if (id !== undefined && (!own(read().created, id) || internal.isLocked(id))) throw new Error('Draft unavailable')
			const tempId = id ?? '__ez_batch_created_' + String(++counter)
			const saved = { ...(values as object) }
			const fields = writable('creating')
			createFields.set(
				saved,
				Object.keys(saved).filter((key) => fields.has(key)),
			)
			write((s) => ({ ...s, created: { ...s.created, [tempId]: { tempId, values: saved } } }))
			return tempId
		},
		stageUpdated(id, row, patch) {
			assertConfigured()
			if (internal.isLocked(id) || own(read().created, id)) throw new Error('Row unavailable')
			const prev = own(read().updated, id)
			const baseline: Record<string, unknown> = { ...(prev?.baseline as object) }
			const values: Record<string, unknown> = { ...(prev?.values as object) }
			for (const [k, v] of Object.entries(patch)) {
				if (!Object.hasOwn(baseline, k))
					Object.defineProperty(baseline, k, {
						value: (row as Record<string, unknown>)[k],
						enumerable: true,
						configurable: true,
					})
				if (Object.is(v, baseline[k])) {
					Reflect.deleteProperty(values, k)
					Reflect.deleteProperty(baseline, k)
				} else Object.defineProperty(values, k, { value: v, enumerable: true, configurable: true })
			}
			write((s) => ({
				...s,
				updated: Object.keys(values).length
					? {
							...s.updated,
							[id]: { row: prev?.row ?? row, rowId: id, values, baseline, order: prev?.order ?? ++counter },
						}
					: without(s.updated, [id]),
			}))
		},
		stageDeletes(rows) {
			assertConfigured()
			const s = read(),
				updated = { ...s.updated },
				deleted = { ...s.deleted }
			for (const { rowId, row } of rows) {
				if (own(deleted, rowId) || own(s.created, rowId) || internal.isLocked(rowId)) continue
				const prev = own(updated, rowId)
				Reflect.deleteProperty(updated, rowId)
				Object.defineProperty(deleted, rowId, {
					value: { rowId, row: prev?.row ?? row, order: ++counter, ...(prev ? { previous: prev } : {}) },
					enumerable: true,
					configurable: true,
				})
			}
			write((old) => ({ ...old, updated, deleted }))
		},
		lockDeletes(ids) {
			if (!options().batch) return () => undefined
			const epoch = generation
			const patches = ids.map((id) => [id, own(read().updated, id)] as const)
			for (const id of ids) deleting.add(id)
			write((s) => ({ ...s }))
			let done = false
			return (success) => {
				if (done || generation !== epoch) return
				done = true
				for (const id of ids) deleting.delete(id)
				write((s) => ({
					...s,
					updated: success
						? without(
								s.updated,
								patches.filter(([id, p]) => p && own(s.updated, id) === p).map(([id]) => id),
							)
						: s.updated,
				}))
			}
		},
		isLocked: (id) => submitted.has(id) || deleting.has(id) || own(read().deleted, id) !== undefined,
	}
	assignTableInstanceData('batchFeature', table, { batch: api, _batch: internal, _disposeBatch: dispose })
}
export const batchFeature: TableFeature = {
	getInitialState: (s) => ({ ...s, batch: empty() }),
	initTableInstanceData: (table) => {
		install(table as unknown as BatchTable)
	},
	resetTableInstanceData: (table) => {
		;(table as unknown as { _disposeBatch: () => void })._disposeBatch()
	},
}
