import { act, fireEvent, screen, renderHook } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

import { DataGridOptionsProvider, mergeGridOptionLayers } from '../data-grid-options-context'
import { normalizeControlledState } from '../normalize-controlled-state'
import { extractState, parseState } from '../state'
import { renderGrid, TEST_FEATURES } from '../test-utils'
import { useDataGrid } from '../use-data-grid'

import { DataGrid } from './data-grid'

import type { ReactNode } from 'react'

type User = { id: string; name: string; level: number }
const ada = { id: 'a', name: 'Ada', level: 1 }
const columns = [
	{ accessorKey: 'name' as const, header: 'Name' },
	{ accessorKey: 'level' as const, header: 'Level' },
]
const getRowId = (row: User) => row.id

describe('batch rendering', () => {
	it('refreshes unchanged fields without mutating the committed model', async () => {
		const onApply = vi.fn()
		const { table, container } = renderGrid<User>(
			{ data: [ada], columns, getRowId, editing: { batch: true }, batch: { onApply } },
			<DataGrid.Table />,
		)
		await act(async () => {
			table.editing.start('a')
			table.editing.setValue('name', 'Local')
			expect(await table.editing.commit()).toEqual({ ok: true })
		})
		expect(container.querySelector('[data-batch="updated"] [data-batch-changed]')).toHaveTextContent('Local')
		act(() => {
			table.setData([{ ...ada, name: 'Server', level: 8 }])
		})
		expect(screen.getByText('Local')).toBeInTheDocument()
		expect(screen.getByText('8')).toBeInTheDocument()
		expect(table.getRowModel().rows[0]?.getValue('name')).toBe('Server')
		act(() => {
			table.editing.start('a')
		})
		expect(table.editing.getState().values.name).toBe('Local')
		act(() => {
			table.editing.cancel()
		})
		await act(async () => table.batch.apply())
		expect(onApply).toHaveBeenCalledTimes(1)
		expect(screen.getByText('Server')).toBeInTheDocument()
	})
	it.each(['row', 'pin-row', 'modal'] as const)(
		'keeps %s creates outside selection and the row model',
		async (mode) => {
			const onDelete = vi.fn()
			const { table, container } = renderGrid<User>(
				{
					data: [ada],
					columns,
					getRowId,
					selection: true,
					creating: { batch: true, mode },
					deleting: { onDelete, bulk: { onDelete } },
					batch: { onApply: vi.fn() },
				},
				<DataGrid.Table />,
			)
			await act(async () => {
				table.creating.start()
				table.creating.setValue('name', 'Draft')
				expect(await table.creating.commit()).toEqual({ ok: true })
			})
			const draft = container.querySelector('[data-batch="created"]')
			expect(draft).toHaveTextContent('Draft')
			expect(draft?.querySelector('input[type="checkbox"]')).toBeNull()
			act(() => {
				table.toggleAllRowsSelected(true)
			})
			expect(table.getSelectedRowModel().rows.map((r) => r.id)).toEqual(['a'])
			const id = table.batch.get().created[0]?.tempId ?? ''
			await act(async () => table.deleting.bulk.delete([id]))
			expect(onDelete).not.toHaveBeenCalled()
			act(() => {
				table.setData([])
			})
			expect(screen.getByText('Draft')).toBeInTheDocument()
			fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
			expect(table.creating.getState().tempId).toBe(id)
			act(() => {
				table.creating.cancel()
			})
			fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
			expect(table.batch.isDirty()).toBe(false)
			expect(onDelete).not.toHaveBeenCalled()
		},
	)
})

it('reviews off-page changes and applies with no selection or draft', async () => {
	const onApply = vi.fn()
	const { table } = renderGrid<User>(
		{ data: [ada], columns, getRowId, editing: { batch: true }, deleting: { batch: true }, batch: { onApply } },
		<DataGrid.ActionBar>
			{({ batch }) =>
				batch && (
					<>
						<button
							type='button'
							onClick={batch.onReview}
						>
							Review
						</button>
						<button
							type='button'
							onClick={batch.onApply}
							disabled={!batch.canApply}
						>
							Submit
						</button>
						{batch.review}
					</>
				)
			}
		</DataGrid.ActionBar>,
	)
	await act(async () => {
		table.editing.start('a')
		table.editing.setValue('name', 'Edited')
		expect(await table.editing.commit()).toEqual({ ok: true })
		table.setData([])
	})
	fireEvent.click(screen.getByText('Review'))
	expect(screen.getByRole('region')).toHaveTextContent('Not on this page')
	expect(screen.getByRole('region')).toHaveTextContent('Ada → Edited')
	const options = { keys: ['batch' as never] }
	expect(extractState(table, options)).toEqual({})
	expect(parseState(table.store.state, options)).toEqual({})
	expect(normalizeControlledState(undefined, { batch: table.store.state.batch })).toEqual({})
	await act(async () => {
		fireEvent.click(screen.getByText('Submit'))
		await table.batch.apply()
	})
	expect(onApply).toHaveBeenCalledTimes(1)
	expect(screen.queryByText('Review')).toBeNull()
})

it('switches inherited handlers to staging and preserves presentation defaults', () => {
	const onDelete = vi.fn()
	const defaults = {
		editing: { onSave: vi.fn(), mode: 'modal' as const },
		deleting: { onDelete, bulk: { onDelete, confirmation: true } },
	}
	const resolved = mergeGridOptionLayers<typeof TEST_FEATURES, User>(
		defaults,
		{},
		{
			features: TEST_FEATURES,
			columns,
			data: [ada],
			getRowId,
			editing: { batch: true },
			deleting: { batch: true, bulk: true },
			batch: { onApply: vi.fn() },
		},
	)
	expect(resolved.editing).toEqual({ mode: 'modal', batch: true })
	expect(resolved.deleting).toEqual({ batch: true, bulk: { confirmation: true } })
	expect(defaults.deleting.bulk.onDelete).toBe(onDelete)
})

describe('React routing through inherited CRUD defaults', () => {
	for (const creating of [true, false])
		for (const editing of [true, false])
			for (const deleting of [true, false]) {
				it(`creates ${String(creating)}, edits ${String(editing)} and deletes ${String(deleting)} via batch`, async () => {
					const create = vi.fn(),
						edit = vi.fn(),
						remove = vi.fn(),
						apply = vi.fn()
					const data = [ada, { ...ada, id: 'b' }]
					const defaults = {
						creating: { onSave: create },
						editing: { onSave: edit },
						deleting: { onDelete: remove, bulk: { onDelete: remove } },
					}
					const wrapper = ({ children }: { children: ReactNode }) => (
						<DataGridOptionsProvider defaults={defaults}>{children}</DataGridOptionsProvider>
					)
					const { result } = renderHook(
						() =>
							useDataGrid({
								features: TEST_FEATURES,
								data,
								columns,
								getRowId,
								creating: creating ? { batch: true } : true,
								editing: editing ? { batch: true } : true,
								deleting: deleting ? { batch: true, bulk: true } : true,
								batch: { onApply: apply },
							}),
						{ wrapper },
					)
					const t = result.current
					await act(async () => {
						t.creating.start()
						t.creating.setValue('name', 'New')
						expect(await t.creating.commit()).toEqual({ ok: true })
						t.editing.start('a')
						t.editing.setValue('name', 'Changed')
						expect(await t.editing.commit()).toEqual({ ok: true })
						await t.deleting.bulk.delete(['b'])
						expect(t.batch.getPendingCount()).toBe(Number(creating) + Number(editing) + Number(deleting))
						await t.batch.apply()
					})
					expect(create).toHaveBeenCalledTimes(Number(!creating))
					expect(edit).toHaveBeenCalledTimes(Number(!editing))
					expect(remove).toHaveBeenCalledTimes(Number(!deleting))
					expect(apply).toHaveBeenCalledTimes(Number(creating || editing || deleting))
				})
			}
})

it('protects an active revision from Add and imperative start', async () => {
	const { table } = renderGrid<User>(
		{
			data: [ada],
			columns,
			getRowId,
			creating: { batch: true, mode: 'row' },
			deleting: { onDelete: vi.fn() },
			batch: { onApply: vi.fn() },
		},
		<DataGrid.CreateTrigger />,
	)
	await act(async () => {
		table.creating.start()
		table.creating.setValue('name', 'first')
		await table.creating.commit()
	})
	const tempId = table.batch.get().created[0]?.tempId
	if (!tempId) throw new Error('Missing draft')
	act(() => {
		table.batch.editCreated(tempId)
		table.creating.setValue('name', 'second')
		table.creating.start()
	})
	expect(screen.getByText('+ Add').closest('button')).toBeDisabled()
	expect(table.creating.getState()).toMatchObject({ tempId, values: { name: 'second' } })
	act(() => {
		table.creating.cancel()
	})
	expect(screen.getByText('+ Add').closest('button')).toBeEnabled()
})
