import { useGridComponents } from '../components-context'
import { ItemsSourceSlot } from '../items-source'

import { formatBatchValue } from './batch-preview'
import { useDataGridState, useDataGridTable } from './table-context'

/** Only the open Review reads the full write set, including off-page changes. */
export function BatchReview() {
	const table = useDataGridTable<object>()
	const { Button } = useGridComponents().core
	const messages = table.grid.messages.batch
	const state = useDataGridState((s) => s.batch)
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- editing-only grids can omit creatingFeature.
	useDataGridState((s) => s.creating?.tempId)
	const rows = useDataGridState(() => table.getRowModel().rows)
	const visible = new Set(rows.map((row) => row.id))
	const columns = table.getAllLeafColumns()
	const changes = table.batch.get()
	function fields(
		values: object,
		slot: typeof ItemsSourceSlot.Creating | typeof ItemsSourceSlot.Editing,
		baseline?: object,
	) {
		return (
			<dl>
				{Object.entries(values).map(([key, value]) => {
					const column = columns.find(({ columnDef }) => 'accessorKey' in columnDef && columnDef.accessorKey === key)
					const label = column?.columnDef.header
					const format = (v: unknown) => formatBatchValue(v, column ?? { columnDef: {} }, slot, table.grid.messages)
					return (
						<div
							key={key}
							data-batch-changed
						>
							<dt>{typeof label === 'string' ? label : key}</dt>
							<dd>
								{baseline && (
									<>
										<span aria-label={messages.baseline}>{format((baseline as Record<string, unknown>)[key])}</span>{' '}
										→{' '}
									</>
								)}
								<span aria-label={messages.pending}>{format(value)}</span>
							</dd>
						</div>
					)
				})}
			</dl>
		)
	}
	function reset(id: string, created = false) {
		return (
			<Button
				type='button'
				disabled={state.isApplying || (created && !table._batch.canRemoveCreated(id))}
				onClick={() => {
					table.batch.resetRow(id)
				}}
			>
				{created ? messages.removeCreated : messages.reset}
			</Button>
		)
	}
	return (
		<div
			role='region'
			aria-label={messages.review}
			data-slot='action-bar-review-panel'
		>
			{changes.created.map(({ tempId, values }, i) => (
				<div
					key={tempId}
					data-batch='created'
				>
					<strong>
						{messages.created({ count: 1 })} · {i + 1}
					</strong>
					{fields(values, ItemsSourceSlot.Creating)}
					{reset(tempId, true)}
				</div>
			))}
			{changes.updated.map(({ rowId, values, row }) => (
				<div
					key={rowId}
					data-batch='updated'
				>
					<strong>
						{rowId} · {messages.updated({ count: 1 })}
					</strong>
					{!visible.has(rowId) && <span> {messages.offPage}</span>}
					{fields(values, ItemsSourceSlot.Editing, state.updated[rowId]?.baseline ?? row)}
					{reset(rowId)}
				</div>
			))}
			{changes.deleted.map(({ rowId }) => (
				<div
					key={rowId}
					data-batch='deleted'
				>
					<strong>
						{rowId} · {messages.deleted({ count: 1 })}
					</strong>
					{!visible.has(rowId) && <span> {messages.offPage}</span>}
					<Button
						type='button'
						disabled={state.isApplying}
						onClick={() => {
							table.batch.restoreRow(rowId)
						}}
					>
						{messages.restore}
					</Button>
					{reset(rowId)}
				</div>
			))}
		</div>
	)
}
