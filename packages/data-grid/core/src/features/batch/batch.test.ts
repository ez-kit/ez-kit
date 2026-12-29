import { describe, expect, it, vi } from 'vitest'

import { createTable } from '../../create-table'
import { allDataGridFeatures } from '../all'

import type { BatchInternals, BatchConfig } from './batch'

function internals(table: object) {
	return (table as { _batch: BatchInternals<Item> })._batch
}
type Item = { id: string; name: string; score: number }
const first = { id: '9', name: 'Ada', score: 1 }
const other = { id: '2', name: 'Bob', score: 2 }
function grid(onApply: BatchConfig<Item>['onApply'] = vi.fn()) {
	return createTable({
		features: allDataGridFeatures,
		data: [first, other],
		getRowId: (r) => r.id,
		columns: [
			{ id: 'alias', accessorKey: 'name' },
			{ accessorKey: 'score' },
			{ id: 'summary', accessorFn: (r) => r.name + String(r.score), editing: false, creating: false },
		],
		batch: { onApply },
		creating: { batch: true },
		editing: { batch: true },
		deleting: { batch: true, bulk: true },
	})
}
describe('batch write set', () => {
	it('projects changed keys over the latest base while retaining the first source', async () => {
		const apply = vi.fn()
		const t = grid(apply)
		t.editing.start('9')
		t.editing.setValue('alias', 'Grace')
		expect(await t.editing.commit()).toEqual({ ok: true })
		expect(t.batch.getCellValue('9', 'alias')).toBe('Grace')
		t.setData([{ ...first, score: 5 }])
		expect(t.batch.getCellValue('9', 'summary')).toBe('Grace5')
		expect(t.getRowModel().rows[0]?.getValue('alias')).toBe('Ada')
		t.setData([other])
		internals(t).stageUpdated('2', other, { score: 3 })
		internals(t).stageDeletes([{ rowId: '9', row: first }])
		expect(t.batch.get().updated.map((e) => e.rowId)).toEqual(['2'])
		t.batch.restoreRow('9')
		expect(t.batch.get().updated).toEqual([
			{ rowId: '9', row: first, values: { name: 'Grace' } },
			{ rowId: '2', row: other, values: { score: 3 } },
		])
		await t.batch.apply()
		expect(apply).toHaveBeenCalledTimes(1)
		expect(t.batch.isDirty()).toBe(false)
	})
	it('revises an incomplete draft without inventing a domain id', async () => {
		const t = grid()
		t.creating.start()
		t.creating.setValue('alias', 'Draft')
		expect(await t.creating.commit()).toEqual({ ok: true })
		const id = t.batch.get().created[0]?.tempId ?? ''
		t.batch.editCreated(id)
		expect(t.creating.getState().values.alias).toBe('Draft')
		t.creating.setValue('alias', 'Revised')
		expect(await t.creating.commit()).toEqual({ ok: true })
		expect(t.batch.get().created).toEqual([{ tempId: id, values: { name: 'Revised' } }])
		t.batch.resetRow(id)
		expect(t.batch.isDirty()).toBe(false)
	})
	it('deduplicates Apply and keeps independent changes and failed submissions', async () => {
		let finish = () => {}
		const error = new Error('offline')
		const apply = vi
			.fn()
			.mockRejectedValueOnce(error)
			.mockImplementation(
				() =>
					new Promise<void>((resolve) => {
						finish = resolve
					}),
			)
		const t = grid(apply)
		internals(t).stageUpdated('9', first, { score: 4 })
		await expect(t.batch.apply()).rejects.toBe(error)
		const request = t.batch.apply()
		expect(t.batch.isApplying()).toBe(true)
		t.batch.resetRow('9')
		expect(t.batch.getPendingCount()).toBe(1)
		expect(t.batch.apply()).toBe(request)
		await Promise.resolve()
		t.batch.resetRow('9')
		expect(t.batch.getRowStatus('9')).toBe('updated')
		internals(t).stageUpdated('2', other, { score: 8 })
		finish()
		await request
		expect(t.batch.get().updated.map((x) => x.rowId)).toEqual(['2'])
	})
	it('keeps overlapping patches until immediate deletion succeeds', async () => {
		const t = grid()
		internals(t).stageUpdated('9', first, { score: 4 })
		const fail = internals(t).lockDeletes(['9'])
		await expect(t.batch.apply()).rejects.toThrow()
		fail(false)
		expect(t.batch.canApply()).toBe(true)
		const success = internals(t).lockDeletes(['9'])
		success(true)
		expect(t.batch.isDirty()).toBe(false)
	})
	it('aborts on full reset and ignores a late completion', async () => {
		let signal: AbortSignal | undefined
		let finish = () => {}
		const t = grid(
			(input) =>
				new Promise<void>((resolve) => {
					signal = input.signal
					finish = resolve
				}),
		)
		internals(t).stageUpdated('9', first, { score: 4 })
		const pending = t.batch.apply()
		await Promise.resolve()
		t.reset()
		expect(signal?.aborted).toBe(true)
		internals(t).stageUpdated('9', first, { score: 8 })
		finish()
		await pending
		expect(t.batch.getRowValues('9')?.score).toBe(8)
	})
})

describe('mixed strategies', () => {
	for (const creating of [true, false])
		for (const editing of [true, false])
			for (const deleting of [true, false]) {
				it(`routes create=${String(creating)}, edit=${String(editing)}, delete=${String(deleting)}`, async () => {
					const create = vi.fn(),
						edit = vi.fn(),
						remove = vi.fn(),
						apply = vi.fn()
					const t = createTable({
						features: allDataGridFeatures,
						data: [first, other],
						columns: [{ accessorKey: 'name' }],
						getRowId: (r) => r.id,
						creating: creating ? { batch: true } : { onSave: create },
						editing: editing ? { batch: true } : { onSave: edit },
						deleting: deleting ? { batch: true, bulk: true } : { onDelete: remove },
						batch: { onApply: apply },
					})
					t.creating.start()
					t.creating.setValue('name', 'Draft')
					expect(await t.creating.commit()).toEqual({ ok: true })
					t.editing.start('9')
					t.editing.setValue('name', 'Edited')
					expect(await t.editing.commit()).toEqual({ ok: true })
					await t.deleting.delete('2')
					expect(create).toHaveBeenCalledTimes(creating ? 0 : 1)
					expect(edit).toHaveBeenCalledTimes(editing ? 0 : 1)
					expect(remove).toHaveBeenCalledTimes(deleting ? 0 : 1)
					expect(t.batch.get().created).toHaveLength(Number(creating))
					expect(t.batch.get().updated).toHaveLength(Number(editing))
					expect(t.batch.get().deleted).toHaveLength(Number(deleting))
					await t.batch.apply()
					expect(apply).toHaveBeenCalledTimes(creating || editing || deleting ? 1 : 0)
				})
			}
	it('reverts a field to its baseline and reveals a newer server value', () => {
		const t = grid()
		internals(t).stageUpdated('9', first, { name: 'Edited', score: 0 })
		t.setData([{ ...first, score: 7 }])
		internals(t).stageUpdated('9', first, { score: 1 })
		expect(t.batch.getRowValues('9')).toEqual({ ...first, name: 'Edited', score: 7 })
		internals(t).stageUpdated('9', first, { name: 'Ada' })
		expect(t.batch.isDirty()).toBe(false)
	})
	it('applies a staged bulk deletion once, excluding drafts, duplicates and missing rows', async () => {
		const onApply = vi.fn()
		const t = grid(onApply)
		const draft = internals(t).stageCreated({ name: 'Draft' })
		await t.deleting.bulk.delete([draft, '2', '2', 'missing', '9'])
		expect(t.batch.get().deleted.map((x) => x.rowId)).toEqual(['2', '9'])
		expect(t.batch.get().created).toHaveLength(1)
		await t.batch.apply()
		expect(onApply).toHaveBeenCalledTimes(1)
	})
	it('waits for the cell commit before taking the snapshot', async () => {
		const onApply = vi.fn()
		const t = grid(onApply)
		t.editing.startCell('9', 'alias')
		t.editing.setValue('alias', 'Now')
		const commit = t.editing.commitCell()
		await t.batch.apply()
		expect(await commit).toEqual({ ok: true })
		expect(onApply).toHaveBeenCalledWith(
			expect.objectContaining({ updated: [{ rowId: '9', row: first, values: { name: 'Now' } }] }),
		)
	})
})

it('keeps an independent immediate delete alive and drops only successful patches', async () => {
	const releases = new Map<string, () => void>()
	const signals = new Map<string, AbortSignal>()
	const t = createTable({
		features: allDataGridFeatures,
		data: [first, other],
		columns: [{ accessorKey: 'name' }],
		getRowId: (r) => r.id,
		editing: { batch: true },
		batch: { onApply: vi.fn() },
		deleting: {
			onDelete: ({ rowId, signal }) =>
				new Promise<void>((resolve) => {
					signals.set(rowId, signal)
					releases.set(rowId, resolve)
				}),
		},
	})
	internals(t).stageUpdated(first.id, first, { name: 'Edited' })
	const one = t.deleting.delete(first.id)
	const two = t.deleting.delete(other.id)
	expect(signals.get(first.id)?.aborted).toBe(false)
	expect(t.batch.canApply()).toBe(false)
	await expect(t.batch.apply()).rejects.toThrow()
	releases.get(other.id)?.()
	await two
	expect(t.batch.getRowStatus(first.id)).toBe('updated')
	releases.get(first.id)?.()
	await one
	expect(t.batch.isDirty()).toBe(false)
})

it('rejects invalid write configurations before any mutation', () => {
	const base = {
		features: allDataGridFeatures,
		data: [first],
		columns: [{ accessorKey: 'name' as const }],
		getRowId: (row: Item) => row.id,
	}
	const onSave = vi.fn()
	expect(() => createTable({ ...base, editing: { batch: true } })).toThrow('batch.onApply')
	expect(() =>
		createTable({
			...base,
			batch: { onApply: vi.fn() },
			// @ts-expect-error conflicting write strategies must also fail for untyped clients
			editing: { batch: true, onSave },
		}),
	).toThrow('immediate handler')
	expect(() =>
		createTable({
			...base,
			// @ts-expect-error immediate bulk requires its own handler
			deleting: { onDelete: vi.fn(), bulk: true },
		}),
	).toThrow('bulk.onDelete')
	expect(onSave).not.toHaveBeenCalled()
})

it('keeps staging and coordination out of the public batch commands', () => {
	const { batch } = grid()
	for (const key of [
		'stageCreated',
		'stageUpdated',
		'stageDeletes',
		'stageDelete',
		'isLocked',
		'lockDeletes',
		'hasPending',
	])
		expect(batch).not.toHaveProperty(key)
})

it('rejects duplicate IDs in a page without confusing replacements with duplicates', () => {
	const t = grid()
	t.getRowModel()
	t.setData([other, first])
	expect(t.getRowModel().rows.map((r) => r.id)).toEqual(['2', '9'])
	expect(() => {
		t.setData([first, { ...first, name: 'Duplicate' }])
		t.getRowModel()
	}).toThrow('Duplicate batch row ID')
})

it.each(['creating', 'editing'] as const)('retains a pending %s when its writable field disappears', async (mode) => {
	const onApply = vi.fn()
	const t = grid(onApply)
	if (mode === 'creating') {
		t.creating.start()
		t.creating.setValue('alias', 'Draft')
		expect(await t.creating.commit()).toEqual({ ok: true })
	} else {
		t.editing.start('9')
		t.editing.setValue('alias', 'Draft')
		expect(await t.editing.commit()).toEqual({ ok: true })
	}
	const before = t.batch.get()
	const columns = t.options.columns
	t.setOptions((prev) => ({ ...prev, columns: columns.filter((c) => c.id !== 'alias') }))
	expect(t.batch.canApply()).toBe(false)
	await expect(t.batch.apply()).rejects.toThrow('no longer writable')
	expect(onApply).not.toHaveBeenCalled()
	expect(t.batch.get()).toEqual(before)
	t.setOptions((prev) => ({ ...prev, columns }))
	expect(t.batch.canApply()).toBe(true)
	await t.batch.apply()
	expect(onApply).toHaveBeenCalledOnce()
})

it('counts and submits a large cross-page deletion set once', async () => {
	const onApply = vi.fn<BatchConfig<Item>['onApply']>()
	const t = grid(onApply)
	for (let page = 0; page < 10; page++) {
		const data = Array.from({ length: 100 }, (_, i) => ({ ...first, id: String(page * 100 + i) }))
		t.setData(data)
		await t.deleting.bulk.delete(data.map((r) => r.id))
		expect(t.batch.getPendingCount()).toBe((page + 1) * 100)
	}
	await t.batch.apply()
	expect(onApply).toHaveBeenCalledOnce()
	expect(onApply.mock.calls[0]?.[0].deleted).toHaveLength(1000)
})

it.each([true, false])('excludes a validating edit from bulk delete (batch %s)', async (staged) => {
	let release = () => {}
	const remove = vi.fn()
	const t = createTable({
		features: allDataGridFeatures,
		data: [first, other],
		getRowId: (row) => row.id,
		columns: [{ accessorKey: 'name' }],
		batch: { onApply: vi.fn() },
		editing: {
			batch: true,
			validate: () =>
				new Promise<null>((resolve) => {
					release = () => {
						resolve(null)
					}
				}),
		},
		deleting: staged ? { batch: true, bulk: true } : { onDelete: vi.fn(), bulk: { onDelete: remove } },
	})
	t.editing.start('9')
	t.editing.setValue('name', 'Pending')
	const commit = t.editing.commit()
	await Promise.resolve()
	await t.deleting.bulk.delete(['9', '2'])
	if (staged) expect(t.batch.get().deleted.map((x) => x.rowId)).toEqual(['2'])
	else expect(remove).toHaveBeenCalledWith(expect.objectContaining({ rowIds: ['2'] }))
	release()
	expect(await commit).toEqual({ ok: true })
	expect(t.batch.get().updated.map((x) => x.rowId)).toEqual(['9'])
})

it('round trips a grouped alias, table defaults and an unbound default through draft revision', async () => {
	const t = createTable({
		features: allDataGridFeatures,
		data: [first],
		getRowId: (r) => r.id,
		columns: [
			{
				id: 'identity',
				header: 'Identity',
				columns: [{ id: 'alias', accessorKey: 'name', creating: { defaultValue: 'Column' } }],
			},
		],
		creating: { batch: true, defaultValues: { name: 'Alice', score: 0 } },
		editing: { batch: true },
		batch: { onApply: vi.fn() },
	})
	t.creating.start()
	expect(t.creating.getState().values).toEqual({ alias: 'Alice' })
	expect(await t.creating.commit()).toEqual({ ok: true })
	const tempId = t.batch.get().created[0]?.tempId ?? ''
	expect(t.batch.get().created).toEqual([{ tempId, values: { name: 'Alice', score: 0 } }])
	t.batch.editCreated(tempId)
	expect(t.creating.getState().values.alias).toBe('Alice')
	t.creating.setValue('alias', 'Grace')
	expect(await t.creating.commit()).toEqual({ ok: true })
	expect(t.batch.get().created).toEqual([{ tempId, values: { name: 'Grace', score: 0 } }])
	t.editing.start('9')
	expect(t.editing.getState().values.alias).toBe('Ada')
	t.editing.setValue('alias', 'Edited')
	expect(await t.editing.commit()).toEqual({ ok: true })
	expect(t.batch.get().updated).toEqual([{ rowId: '9', row: first, values: { name: 'Edited' } }])
})

it.each(['create', 'row', 'cell'] as const)('rejects remapping an open %s before Save', async (mode) => {
	const t = grid()
	if (mode === 'create') t.creating.start()
	else if (mode === 'cell') t.editing.startCell('9', 'alias')
	else t.editing.start('9')
	const form = mode === 'create' ? t.creating : t.editing
	form.setValue('alias', 'Do not redirect')
	t.setOptions((prev) => ({ ...prev, columns: [{ id: 'alias', accessorKey: 'score' }] }))
	const result = await (mode === 'cell' ? t.editing.commitCell() : form.commit())
	expect(result.ok).toBe(false)
	expect(form.getState().values.alias).toBe('Do not redirect')
	expect(form.getState().formError).toBeTruthy()
	expect(t.batch.isDirty()).toBe(false)
})

it('seeds each permanent creation form once, including after a full reset', async () => {
	const defaults = vi.fn(() => ({ score: 7, name: 'Default' }))
	const t = createTable({
		features: allDataGridFeatures,
		data: [first],
		getRowId: (r) => r.id,
		columns: [{ id: 'alias', accessorKey: 'name' }, { accessorKey: 'score' }],
		creating: { batch: true, mode: 'pin-row', defaultValues: defaults },
		batch: { onApply: vi.fn() },
	})
	t.creating.setValue('alias', 'Discarded')
	t.reset()
	t.creating.setValue('alias', 'Local')
	expect(await t.creating.commit()).toEqual({ ok: true })
	expect(t.batch.get().created[0]?.values).toEqual({ name: 'Local', score: 7 })
	expect(defaults).toHaveBeenCalledTimes(2)
})

describe('batch form lifetimes', () => {
	it.each(['row', 'cell'])('keeps a pending %s edit staged after switching to immediate saves', async (mode) => {
		const onSave = vi.fn()
		const t = grid()
		t.editing.start('9')
		t.editing.setValue('alias', 'first')
		await t.editing.commit()
		t.setOptions((prev) => ({ ...prev, editing: { onSave } }))
		if (mode === 'cell') t.editing.startCell('9', 'alias')
		else t.editing.start('9')
		t.editing.setValue('alias', 'second')
		expect(await (mode === 'cell' ? t.editing.commitCell() : t.editing.commit())).toEqual({ ok: true })
		expect(onSave).not.toHaveBeenCalled()
		expect(t.batch.get().updated).toEqual([{ rowId: '9', row: first, values: { name: 'second' } }])
		await t.batch.apply()
		t.editing.start('9')
		await t.editing.commit()
		expect(onSave).toHaveBeenCalledTimes(1)
	})
	it('keeps a draft revision local across a change of strategy', async () => {
		const onSave = vi.fn()
		const t = grid()
		const tempId = internals(t).stageCreated({ name: 'first' })
		t.batch.editCreated(tempId)
		t.creating.setValue('alias', 'second')
		t.setOptions((prev) => ({ ...prev, creating: { onSave } }))
		expect(await t.creating.commit()).toEqual({ ok: true })
		t.batch.editCreated(tempId)
		t.creating.setValue('alias', 'third')
		await t.creating.commit()
		expect(onSave).not.toHaveBeenCalled()
		expect(t.batch.get().created).toEqual([{ tempId, values: { name: 'third' } }])
	})
	it.each([true, false])('prefers the writable alias for defaults and revisions (copy first %s)', async (copyFirst) => {
		const editor = { id: 'alias', accessorKey: 'name' as const, creating: { defaultValue: 'Seed' } }
		const copy = { id: 'copy', accessorKey: 'name' as const, creating: false as const, editing: false as const }
		const t = createTable({
			features: allDataGridFeatures,
			data: [first],
			getRowId: (r) => r.id,
			columns: copyFirst ? [copy, editor] : [editor, copy],
			batch: { onApply: vi.fn() },
			creating: { batch: true, defaultValues: { name: 'Alice' } },
		})
		t.creating.start()
		expect(t.creating.getState().values).toEqual({ alias: 'Alice' })
		t.creating.setValue('alias', 'Grace')
		await t.creating.commit()
		const tempId = t.batch.get().created[0]?.tempId
		if (!tempId) throw new Error('Missing draft')
		t.batch.editCreated(tempId)
		expect(t.creating.getState().values).toEqual({ alias: 'Grace' })
		t.creating.setValue('alias', 'Jo')
		await t.creating.commit()
		expect(t.batch.get().created).toEqual([{ tempId, values: { name: 'Jo' } }])
	})
	it('locks Reset immediately while Apply waits for cell validation', async () => {
		const t = grid()
		let release!: () => void
		const validation = new Promise<null>((resolve) => {
			release = () => {
				resolve(null)
			}
		})
		t.setOptions((prev) => ({ ...prev, editing: { batch: true, validate: () => validation } }))
		await t.deleting.bulk.delete(['2'])
		t.editing.startCell('9', 'alias')
		t.editing.setValue('alias', 'Updated')
		const commit = t.editing.commitCell()
		const apply = t.batch.apply()
		expect(t.batch.isApplying()).toBe(true)
		t.batch.reset()
		expect(t.batch.getPendingCount()).toBe(1)
		release()
		await Promise.all([commit, apply])
		expect(t.batch.isApplying()).toBe(false)
		expect(t.batch.isDirty()).toBe(false)
	})
})

it.each(['creating', 'editing'] as const)(
	'keeps an open immediate %s form immediate when batch is enabled',
	async (operation) => {
		const t = grid()
		const onSave = vi.fn()
		t.setOptions((prev) => ({ ...prev, creating: { onSave }, editing: { onSave } }))
		if (operation === 'creating') t.creating.start()
		else t.editing.start('9')
		t[operation].setValue('alias', 'new value')
		t.setOptions((prev) => ({ ...prev, creating: { batch: true }, editing: { batch: true } }))
		expect(await t[operation].commit()).toEqual({ ok: true })
		expect(onSave).toHaveBeenCalledTimes(1)
		expect(t.batch.isDirty()).toBe(false)
	},
)
