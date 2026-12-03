'use client'

/* eslint-disable react-hooks/immutability -- Valtio stores are mutable proxies. */

import { persistControls } from '@ez-kit/va-store/persist'
import { useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { preferences } from './persist-fields/store'

export default function PersistFieldsExample() {
	const [revision, setRevision] = useState(0)
	return (
		<preferences.Provider key={revision}>
			<Controls
				reopen={() => {
					setRevision((value) => value + 1)
				}}
			/>
		</preferences.Provider>
	)
}

function Controls({ reopen }: { reopen: () => void }) {
	const id = useId()
	const store = preferences.useStore()
	const theme = preferences.useSelector((state) => state.theme)
	const draft = preferences.useSelector((state) => state.draft)
	const [error, setError] = useState('')

	async function saveAndReopen() {
		try {
			await persistControls(store).flush()
			reopen()
		} catch (reason) {
			setError(reason instanceof Error ? reason.message : String(reason))
		}
	}

	return (
		<div className='space-y-3'>
			<p>
				Theme: <output>{theme}</output>
			</p>
			<div className='flex flex-wrap items-center gap-2'>
				<Label htmlFor={id}>Draft</Label>
				<Input
					id={id}
					className='w-48'
					value={draft}
					onChange={(event) => {
						store.draft = event.target.value
					}}
				/>
			</div>
			<div className='flex flex-wrap gap-2'>
				<Button
					type='button'
					onClick={() => {
						store.theme = theme === 'light' ? 'dark' : 'light'
					}}
				>
					Toggle theme
				</Button>
				<Button
					type='button'
					variant='outline'
					onClick={() => void saveAndReopen()}
				>
					Save and reopen
				</Button>
			</div>
			{error ? <p role='alert'>{error}</p> : null}
		</div>
	)
}
