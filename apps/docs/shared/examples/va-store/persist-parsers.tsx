'use client'

import { persistStatus } from '@ez-kit/va-store/persist'
import { useState } from 'react'
import { useSnapshot } from 'valtio'

import { Button } from '@/components/ui/button'

import { createExample } from './persist-parsers/store'

export default function ParsersExample() {
	const [example] = useState(createExample)
	return (
		<example.settings.Provider>
			<Controls example={example} />
		</example.settings.Provider>
	)
}

function Controls({ example: { settings, memory } }: { example: ReturnType<typeof createExample> }) {
	const store = settings.useStore()
	const fontScale = settings.useSelector((state) => state.fontScale)
	const restore = useSnapshot(persistStatus(store)).restore

	return (
		<div className='space-y-3'>
			<p>
				Font scale: <output>{fontScale}</output>
			</p>
			<div className='flex flex-wrap gap-2'>
				<Button
					type='button'
					onClick={() => {
						memory.replace({ version: 1, state: { fontScale: 1.5 } })
					}}
				>
					Load valid snapshot
				</Button>
				<Button
					type='button'
					variant='outline'
					onClick={() => {
						memory.replace({ version: 1, state: { fontScale: 9 } })
					}}
				>
					Load invalid snapshot
				</Button>
				<Button
					type='button'
					variant='outline'
					onClick={() => {
						memory.replace({ version: 0, state: { fontPercent: 125 } })
					}}
				>
					Load legacy snapshot
				</Button>
			</div>
			<p role='status'>Restore: {restore}</p>
		</div>
	)
}
