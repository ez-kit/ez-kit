import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderGrid } from '../test-utils'

import { DataGrid } from './data-grid'

type Row = { id: string; status: string }
const columns = [
	{
		accessorKey: 'status' as const,
		header: 'Status',
		cell: { type: 'select' as const, config: {} },
		creating: { items: [{ value: 'ready', label: 'Ready to ship' }] },
	},
]

describe('BatchReview', () => {
	it('uses static create labels and keeps the active create form from being removed', async () => {
		const { table, container } = renderGrid<Row>(
			{
				data: [],
				columns,
				getRowId: (row) => row.id,
				creating: { batch: true, mode: 'modal' },
				batch: { onApply: vi.fn() },
			},
			<>
				<DataGrid.Table />
				<DataGrid.ActionBar>
					{({ batch }) => (
						<>
							<button
								type='button'
								onClick={batch?.onReview}
							>
								Review
							</button>
							{batch?.review}
						</>
					)}
				</DataGrid.ActionBar>
			</>,
		)

		await act(async () => {
			table.creating.start()
			table.creating.setValue('status', 'ready')
			expect(await table.creating.commit()).toEqual({ ok: true })
		})
		expect(container.querySelector('[data-batch="created"]')).toHaveTextContent('Ready to ship')
		const tempId = table.batch.get().created[0]?.tempId
		expect(tempId).toBeDefined()

		fireEvent.click(screen.getByRole('button', { name: 'Review' }))
		const remove = within(screen.getByRole('region')).getByRole('button', { name: 'Remove' })
		expect(remove).toBeEnabled()
		act(() => {
			table.batch.editCreated(tempId ?? '')
		})
		expect(screen.getByRole('region')).toHaveTextContent('Ready to ship')
		expect(remove).toBeDisabled()
		act(() => {
			table.creating.cancel()
		})
		expect(remove).toBeEnabled()
	})
})
