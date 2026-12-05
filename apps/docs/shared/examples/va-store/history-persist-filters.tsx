'use client'

/* eslint-disable react-hooks/immutability -- valtio proxies are designed to be mutated directly; this demo writes through the raw mutable proxy from useStore() */

import { createContextStore, pipe, useHistory, withHistory } from '@ez-kit/va-store'
import { createJSONStorage, localStorageAdapter, persist, persistStatus } from '@ez-kit/va-store/persist'
import { RedoIcon, UndoIcon } from 'lucide-react'
import { useEffect, useId } from 'react'
import { proxy, useSnapshot } from 'valtio'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { SegmentedControl } from './history-segmented-control'

const SORTS = ['newest', 'price'] as const
type Sort = (typeof SORTS)[number]

type Filters = {
	q: string
	sort: Sort
}

const options = {
	name: 'ez-kit-history-filters',
	storage: createJSONStorage(localStorageAdapter()),
}

const filtersStore = createContextStore(() =>
	persist(pipe(proxy<Filters>({ q: '', sort: 'newest' }), withHistory({ defaultPaused: true })), options),
)

function FilterControls() {
	const queryId = useId()
	const snap = filtersStore.useSnapshot()
	const store = filtersStore.useStore()

	const hydrated = useSnapshot(persistStatus(store)).restore === 'ready'
	const { undo, redo, canUndo, canRedo, pasts, futures } = useHistory(store)

	// Recording starts paused, so hydration from the URL is not an undo step. Resume once it lands.
	useEffect(() => {
		if (hydrated) store.history.resume()
	}, [hydrated, store])

	return (
		<div className='grid gap-4'>
			<div className='flex flex-wrap items-end gap-4'>
				<div className='grid gap-1.5'>
					<Label htmlFor={queryId}>Search</Label>
					<Input
						id={queryId}
						className='w-44'
						value={snap.q}
						placeholder='search…'
						onChange={(event) => {
							store.q = event.target.value
						}}
					/>
				</div>
				<div className='grid gap-1.5'>
					<Label>Sort</Label>
					<SegmentedControl
						options={SORTS}
						value={snap.sort}
						onChange={(sort) => {
							store.sort = sort
						}}
					/>
				</div>
			</div>

			<div className='flex flex-wrap items-center gap-2'>
				<Button
					variant='outline'
					size='sm'
					disabled={!canUndo}
					onClick={undo}
				>
					<UndoIcon />
					Undo
				</Button>
				<Button
					variant='outline'
					size='sm'
					disabled={!canRedo}
					onClick={redo}
				>
					<RedoIcon />
					Redo
				</Button>
				<Badge variant='secondary'>{pasts.length} back</Badge>
				<Badge variant='secondary'>{futures.length} forward</Badge>
				<span className='text-xs text-muted-foreground'>
					{hydrated ? 'hydrated — recording' : 'hydrating — recording paused'}
				</span>
			</div>
		</div>
	)
}

export default function HistoryPersistFiltersExample() {
	return (
		<filtersStore.Provider>
			<FilterControls />
		</filtersStore.Provider>
	)
}
