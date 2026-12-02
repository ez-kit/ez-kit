'use client'

/* eslint-disable react-hooks/immutability -- Valtio stores are mutable proxies. */

import { persistControls } from '@ez-kit/va-store/persist'
import { useId, useState } from 'react'
import { useLocation } from 'react-router'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

import { listStore } from './store'

export function ListControls() {
	const queryId = useId()
	const densityId = useId()
	const snap = listStore.useSnapshot()
	const store = listStore.useStore()
	const { search } = useLocation()
	const [result, setResult] = useState('')

	async function save() {
		const outcomes = await persistControls(store).flushAll()
		setResult(
			Object.entries(outcomes)
				.map(([source, outcome]) => `${source}: ${outcome.status === 'fulfilled' ? 'saved' : 'failed'}`)
				.join(' · '),
		)
	}

	return (
		<div>
			<div className='flex flex-wrap items-center gap-4'>
				<div className='flex items-center gap-2'>
					<Label htmlFor={queryId}>q (URL)</Label>
					<Input
						id={queryId}
						className='w-40'
						value={snap.q}
						placeholder='search…'
						onChange={(event) => {
							store.q = event.target.value
						}}
					/>
				</div>
				<div className='flex items-center gap-2'>
					<Label htmlFor={densityId}>density (storage)</Label>
					<NativeSelect
						id={densityId}
						size='sm'
						value={snap.density}
						onChange={(event) => {
							store.density = event.target.value === 'compact' ? 'compact' : 'comfortable'
						}}
					>
						<NativeSelectOption value='comfortable'>comfortable</NativeSelectOption>
						<NativeSelectOption value='compact'>compact</NativeSelectOption>
					</NativeSelect>
				</div>
			</div>
			<p>
				Query: <code>{search || '(empty)'}</code>
			</p>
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
