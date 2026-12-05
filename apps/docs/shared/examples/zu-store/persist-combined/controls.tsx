'use client'

import { useId, useState } from 'react'
import { useLocation } from 'react-router'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { listStore } from './store'

const columns = { product: 'Product', category: 'Category' }
const products = [
	{ product: 'Hiking boots', category: 'Outdoor' },
	{ product: 'Work boots', category: 'Workwear' },
	{ product: 'Running shoes', category: 'Sport' },
]

export function ListControls() {
	const queryId = useId()
	const q = listStore.useSelector((state) => state.q)
	const columnOrder = listStore.useSelector((state) => state.columnOrder)
	const store = listStore.useStore()
	const { search } = useLocation()
	const [result, setResult] = useState('')

	async function save() {
		const [url, preferences] = await store.persist.flushAll()
		setResult(
			`URL: ${url?.status === 'fulfilled' ? 'saved' : 'failed'} · localStorage: ${preferences?.status === 'fulfilled' ? 'saved' : 'failed'}`,
		)
	}

	return (
		<div>
			<div className='flex flex-wrap items-center gap-4'>
				<div className='flex items-center gap-2'>
					<Label htmlFor={queryId}>Filter by product</Label>
					<Input
						id={queryId}
						className='w-40'
						value={q}
						placeholder='search…'
						onChange={(event) => {
							store.setState({ q: event.target.value })
						}}
					/>
				</div>
				<Button
					type='button'
					variant='outline'
					onClick={() => {
						store.setState({ columnOrder: [...columnOrder].reverse() })
					}}
				>
					Swap columns
				</Button>
			</div>
			<p>
				Query: <code>{search || '(empty)'}</code>
			</p>
			<table
				aria-label='Products'
				className='my-3 w-full text-left'
			>
				<thead>
					<tr>
						{columnOrder.map((column) => (
							<th
								key={column}
								scope='col'
							>
								{columns[column]}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{products
						.filter(({ product }) => product.toLowerCase().includes(q.toLowerCase()))
						.map((row) => (
							<tr key={row.product}>
								{columnOrder.map((column) => (
									<td key={column}>{row[column]}</td>
								))}
							</tr>
						))}
				</tbody>
			</table>
			<div className='mt-3 flex flex-wrap items-center gap-3'>
				<Button
					type='button'
					variant='outline'
					onClick={() => void save()}
				>
					Save both sources
				</Button>
				<output aria-live='polite'>{result}</output>
			</div>
		</div>
	)
}
