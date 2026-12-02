'use client'

import { createStoreCache } from '@ez-kit/zu-store'
import { createJSONStorage, localStorageAdapter, persist } from '@ez-kit/zu-store/persist'
import { useState } from 'react'
import { createStore } from 'zustand/vanilla'

import { Button } from '@/components/ui/button'

const cache = createStoreCache({ gcTime: Infinity })
const options = { name: 'ez-kit-guide-zu-store-cached-width', storage: createJSONStorage(localStorageAdapter()) }
const panels = cache.createCachedStore(
	() => createStore<{ width: number }>()(persist((): { width: number } => ({ width: 320 }), options)),
	{ name: 'layout' },
)

function Panel() {
	const store = panels.useStore()
	const width = panels.useSelector((state) => state.width)
	return (
		<div className='space-y-2'>
			<p>Panel width: {width}</p>
			<Button
				type='button'
				onClick={() => {
					store.setState({ width: width + 40 })
				}}
			>
				Increase width
			</Button>
		</div>
	)
}

export default function CachedPreferencesExample() {
	const [id, setId] = useState('first')
	return (
		<cache.Provider>
			<div className='space-y-3'>
				<Button
					type='button'
					variant='outline'
					onClick={() => {
						setId(id === 'first' ? 'second' : 'first')
					}}
				>
					Switch panel ({id})
				</Button>
				<cache.Scope path={['dashboard']}>
					<panels.Provider id={id}>
						<Panel />
					</panels.Provider>
				</cache.Scope>
			</div>
		</cache.Provider>
	)
}
