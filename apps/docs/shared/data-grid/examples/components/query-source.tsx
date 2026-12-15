'use client'

import { createDataGrid, DefaultLayout, ValidationError } from '@ez-kit/data-grid-react'
import { allDataGridFeatures } from '@ez-kit/data-grid-react/features/all'
import { createDataGridSource, useGridQuery, withQuery } from '@ez-kit/qc-react/data-grid'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

import { allComponents, cellTypes } from 'shared/GridKit'

const defaultKit = withQuery(createDataGrid({ components: allComponents, cellTypes, features: allDataGridFeatures }))
type User = { id: string; name: string }
type Criteria = { search: string; sorted: boolean; descending: boolean; limit: number }
type Page = { items: User[]; total: number; next: number | null }
type DeleteResult = { deletedIds: string[]; failed: (User & { reason: string })[] }
async function ensureSuccess(response: Response, isFormSubmission = false) {
	if (response.ok) return

	const body = (await response.json().catch(() => undefined)) as { message?: string } | undefined
	const message = body?.message ?? `Request failed (HTTP ${String(response.status)})`
	if (isFormSubmission && response.status === 422) throw new ValidationError({ formError: message })

	throw new Error(message)
}

function createDemoApi() {
	const endpoint = `/api/examples/query-source/${crypto.randomUUID()}`
	let pendingWrite = Promise.resolve()
	let failNextRead = false

	async function fetchUsers(args: Criteria & { offset: number }, { signal }: { signal: AbortSignal }): Promise<Page> {
		const params = new URLSearchParams(Object.entries(args).map(([key, value]) => [key, String(value)]))
		const headers = new Headers()
		if (failNextRead) headers.set('x-demo-fail-read', '1')
		failNextRead = false

		const response = await fetch(`${endpoint}?${params.toString()}`, { signal, headers })
		await ensureSuccess(response)
		return response.json() as Promise<Page>
	}

	function writeUsers(method: 'POST' | 'PATCH' | 'DELETE', body: object) {
		// Each write reads the snapshot saved by the previous response.
		const write = pendingWrite.then(async () => {
			const response = await fetch(endpoint, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body),
			})
			await ensureSuccess(response, method !== 'DELETE')
			return response
		})
		pendingWrite = write.then(
			() => undefined,
			() => undefined,
		)
		return write
	}

	async function deleteUsers(values: { ids: string[] }): Promise<DeleteResult> {
		const response = await writeUsers('DELETE', values)
		return response.json() as Promise<DeleteResult>
	}

	const source = createDataGridSource({
		key: ['query-example-users'],
		read: {
			fetcher: fetchUsers,
			prepareArgs: (input) => ({
				offset: input.mode === 'infinite' ? input.pageParam : input.pageIndex * input.pageSize,
				limit: input.pageSize,
				search: typeof input.params.globalFilter === 'string' ? input.params.globalFilter : '',
				sorted: input.params.sorting.length > 0,
				descending: input.params.sorting[0]?.desc ?? false,
			}),
			getItems: (page) => page.items,
			getTotal: (page) => page.total,
			infinite: {
				initialPageParam: 0,
				getNextPageParam: (page) => page.next,
			},
		},
		create: {
			prepareArgs: ({ values }) => ({ name: values.name ?? '' }),
			fetcher: async (values: { name: string }) => {
				await writeUsers('POST', values)
			},
		},
		update: {
			prepareArgs: ({ row, values }) => {
				if (!row) throw new Error('User is no longer available')
				return { id: row.id, name: values.name ?? '' }
			},
			fetcher: async (values: User) => {
				await writeUsers('PATCH', values)
			},
		},
		delete: {
			prepareArgs: ({ row }) => ({ ids: [row.id] }),
			fetcher: async (values: { ids: string[] }) => {
				const result = await deleteUsers(values)
				const failure = result.failed[0]
				if (failure) throw new Error(failure.reason)
			},
		},
		deleteMany: {
			prepareArgs: ({ rowIds }) => ({ ids: rowIds }),
			fetcher: deleteUsers,
		},
	})
	return {
		source,
		failNextRead: () => {
			failNextRead = true
		},
	}
}

function QueryControls({ failNextRead }: { failNextRead: () => void }) {
	const { query, deleteMany } = useGridQuery<ReturnType<typeof createDemoApi>['source']>()
	const deletion = deleteMany.data
	return (
		<div className='space-y-2'>
			{query.isError ? <p role='alert'>{query.error.message}</p> : null}
			<button
				type='button'
				className='rounded-md border px-3 py-1.5 text-sm disabled:opacity-50'
				disabled={query.isFetching}
				onClick={() => {
					if (!query.isError) failNextRead()
					void query.refetch()
				}}
			>
				{query.isError ? 'Retry refresh' : 'Simulate refresh failure'}
			</button>
			{deletion && deletion.failed.length > 0 ? (
				<div role='status'>
					<p>
						Deleted {deletion.deletedIds.length}. Could not delete {deletion.failed.length}.
					</p>
					<ul>
						{deletion.failed.map(({ id, name, reason }) => (
							<li key={id}>
								{name}: {reason}
							</li>
						))}
					</ul>
				</div>
			) : null}
		</div>
	)
}

const columns = [{ accessorKey: 'name' as const, header: 'Name', cell: { type: 'text' as const } }]
function ConnectedExample({ kit }: { kit: typeof defaultKit }) {
	const { DataGrid } = kit
	const [api] = useState(createDemoApi)
	const [mode, setMode] = useState<'pages' | 'infinite'>('pages')
	return (
		<>
			<label>
				Pagination mode{' '}
				<select
					value={mode}
					onChange={(event) => {
						setMode(event.target.value === 'infinite' ? 'infinite' : 'pages')
					}}
				>
					<option value='pages'>Pages</option>
					<option value='infinite'>Infinite</option>
				</select>
			</label>
			<DataGrid
				dataSource={api.source}
				columns={columns}
				getRowId={(row) => row.id}
				pagination={{ mode, pageSize: 3, trigger: 'manual' }}
				sorting
				globalFiltering
				selection
				creating={{ mode: 'modal' }}
				editing={{ mode: 'modal' }}
				deleting={{
					confirmation: { title: 'Delete this user?' },
					bulk: { confirmation: { title: 'Delete selected users?' } },
				}}
			>
				<QueryControls failNextRead={api.failNextRead} />
				<DefaultLayout />
			</DataGrid>
		</>
	)
}

function ExampleRoot({ kit }: { kit: typeof defaultKit }) {
	const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
	return (
		<QueryClientProvider client={client}>
			<ConnectedExample kit={kit} />
		</QueryClientProvider>
	)
}
export function QuerySourceExample({ kit = defaultKit }: { kit?: typeof defaultKit } = {}) {
	return <ExampleRoot kit={kit} />
}
