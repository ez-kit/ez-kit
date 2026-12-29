import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderGrid } from '../test-utils'

import { DataGrid } from './data-grid'

type User = { id: string; name: string }
const users: User[] = [
	{ id: 'a', name: 'Ada' },
	{ id: 'b', name: 'Bob' },
]
const columns = [{ accessorKey: 'name' as const, header: 'Name' }]
const getRowId = (row: User) => row.id

function renderBatchBar(onApply = vi.fn()) {
	return renderGrid<User>(
		{
			data: users,
			columns,
			getRowId,
			selection: true,
			draft: true,
			sorting: { manual: true },
			editing: { batch: true },
			batch: { onApply },
		},
		<DataGrid.ActionBar>
			{({ selection, draft, batch }) => (
				<div
					data-testid='batch-bar'
					data-selection={selection ? 'present' : 'absent'}
					data-filter={draft?.pending.columnFilters ? 'pending' : 'clean'}
					data-batch={batch ? 'present' : 'absent'}
					data-review={batch?.reviewOpen ? 'open' : 'closed'}
				>
					{batch?.review}
					{batch?.error && <span role='alert'>{batch.error}</span>}
					{batch && (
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
							>
								Apply
							</button>
						</>
					)}
				</div>
			)}
		</DataGrid.ActionBar>,
	)
}

async function stageEdit(table: ReturnType<typeof renderBatchBar>['table']) {
	await act(async () => {
		table.editing.start('a')
		table.editing.setValue('name', 'Updated')
		expect(await table.editing.commit()).toEqual({ ok: true })
	})
}

describe('ActionBar batch sections', () => {
	it('keeps selection, pending filters, and batch writes visible together', async () => {
		const { table } = renderBatchBar()
		act(() => {
			table.setRowSelection({ a: true })
			table.setColumnFilters([{ id: 'name', value: 'Ada' }])
		})
		await stageEdit(table)

		const bar = screen.getByTestId('batch-bar')
		expect(bar).toHaveAttribute('data-selection', 'present')
		expect(bar).toHaveAttribute('data-filter', 'pending')
		expect(bar).toHaveAttribute('data-batch', 'present')
	})

	it('clears review and a failed-apply message after external reset', async () => {
		const onApply = vi.fn().mockRejectedValue(new Error('server detail'))
		const { table } = renderBatchBar(onApply)
		await stageEdit(table)

		fireEvent.click(screen.getByRole('button', { name: 'Review' }))
		fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
		await screen.findByRole('alert')
		expect(screen.getByTestId('batch-bar')).toHaveAttribute('data-review', 'open')

		act(() => {
			table.batch.reset()
		})
		await waitFor(() => expect(screen.getByTestId('batch-bar')).toHaveAttribute('data-batch', 'absent'))
		await stageEdit(table)

		const bar = screen.getByTestId('batch-bar')
		expect(bar).toHaveAttribute('data-review', 'closed')
		expect(screen.queryByRole('alert')).not.toBeInTheDocument()
	})
})

it.each([true, false])('ignores a late Apply after table reset (reject %s)', async (fail) => {
	let finish!: () => void
	const pending = new Promise<void>((resolve, reject) => {
		finish = () => {
			if (fail) reject(new Error('old request'))
			else resolve()
		}
	})
	const onApply = vi.fn(() => pending)
	const { table } = renderBatchBar(onApply)
	await stageEdit(table)
	fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
	await waitFor(() => {
		expect(onApply).toHaveBeenCalledTimes(1)
	})
	act(() => {
		table.reset()
	})
	await stageEdit(table)
	fireEvent.click(screen.getByRole('button', { name: 'Review' }))
	await act(async () => {
		finish()
		await pending.catch(() => undefined)
	})
	expect(screen.getByTestId('batch-bar')).toHaveAttribute('data-review', 'open')
	expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
