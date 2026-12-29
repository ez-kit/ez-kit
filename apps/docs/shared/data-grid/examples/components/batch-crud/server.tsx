'use client'

import {
	batchFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	editingFeature,
	rowPaginationFeature,
	tableFeatures,
} from '@ez-kit/data-grid-core/features'
import { useState } from 'react'

import { DataGrid } from 'shared/DataGrid'

import { columns, makeUsers } from '../_data'

const features = tableFeatures({
	batchFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	editingFeature,
	rowPaginationFeature,
})

/** The mock server holds all users. Only the requested page reaches the grid. */
export function BatchCrudServerExample() {
	const [users, setUsers] = useState(() => makeUsers(18))
	const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 6 })
	const [failNext, setFailNext] = useState(true)
	const [status, setStatus] = useState('Edit users on two pages, then apply both changes.')
	const start = pagination.pageIndex * pagination.pageSize
	return (
		<>
			<label>
				<input
					type='checkbox'
					checked={failNext}
					onChange={(event) => {
						setFailNext(event.target.checked)
					}}
				/>{' '}
				Simulate failure on next Apply
			</label>
			<p role='status'>{status}</p>
			<DataGrid
				features={features}
				data={users.slice(start, start + pagination.pageSize)}
				columns={columns}
				getRowId={(user) => String(user.id)}
				state={{ pagination }}
				pagination={{ manual: true, rowCount: users.length, items: [6, 12], onChange: setPagination }}
				editing={{ mode: 'row', batch: true }}
				batch={{
					onApply: async ({ updated, signal }) => {
						setStatus('Saving changes…')
						await new Promise((resolve) => setTimeout(resolve, 400))
						signal.throwIfAborted()
						if (failNext) {
							setFailNext(false)
							setStatus('The server rejected this attempt. Review your edits and apply again.')
							throw new Error('Simulated write failure')
						}
						const changes = new Map(updated.map((entry) => [entry.rowId, entry.values]))
						setUsers((current) => current.map((user) => ({ ...user, ...changes.get(String(user.id)) })))
						setStatus(`Saved ${String(updated.length)} edits in one request.`)
					},
				}}
			>
				<DataGrid.Table />
				<DataGrid.Pagination />
				<DataGrid.ActionBar />
			</DataGrid>
		</>
	)
}
