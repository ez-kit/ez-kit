'use client'

/* eslint-disable react-hooks/immutability -- Valtio stores are mutable proxies. */

import { persistControls } from '@ez-kit/va-store/persist'
import { useState, useSyncExternalStore } from 'react'

import { Button } from '@/components/ui/button'

import { createExample } from './persist-custom-adapter/store'

export default function CustomAdapterExample() {
	const [example] = useState(createExample)
	return (
		<example.panel.Provider>
			<PanelControls example={example} />
		</example.panel.Provider>
	)
}

function PanelControls({ example: { memory, panel } }: { example: ReturnType<typeof createExample> }) {
	const store = panel.useStore()
	const width = panel.useSelector((state) => state.width)
	const log = useSyncExternalStore(memory.subscribeLog, memory.getLog, memory.getLog)

	return (
		<div className='space-y-3'>
			<p>
				Panel width: <output>{width}</output>
			</p>
			<div className='flex flex-wrap gap-2'>
				<Button
					type='button'
					onClick={() => {
						store.width += 40
					}}
				>
					Increase width
				</Button>
				<Button
					type='button'
					variant='outline'
					onClick={() => {
						memory.replace({ state: { width: width + 100 } })
					}}
				>
					Change storage directly
				</Button>
				<Button
					type='button'
					variant='outline'
					onClick={() => void persistControls(store).reset()}
				>
					Reset snapshot
				</Button>
			</div>
			<pre
				aria-label='Adapter operations'
				className='overflow-x-auto'
			>
				{log.join('\n')}
			</pre>
		</div>
	)
}
