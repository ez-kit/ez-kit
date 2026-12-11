'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { Sheet } from '@ez-kit/overlay-react/adapters/shadcn'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open() {
		setMessage('')
		const session = overlay.open<Record<string, never>, boolean>(({ close, resolve }) => (
			<Sheet side='right'>
				<Sheet.Header>
					<Sheet.Title className='text-lg font-semibold'>Draft settings</Sheet.Title>
					<Sheet.Description>Apply the changes to this draft.</Sheet.Description>
				</Sheet.Header>
				<Sheet.Footer>
					<Button
						variant='outline'
						onClick={() => {
							close('cancel')
						}}
					>
						Cancel
					</Button>
					<Button
						onClick={() => {
							resolve(true)
						}}
					>
						Apply
					</Button>
				</Sheet.Footer>
			</Sheet>
		))

		const result = await session.result
		if (result.status === 'resolved' && result.value) setMessage('Settings applied')
	}

	return (
		<>
			<Button
				onClick={() => {
					void open()
				}}
			>
				Open Sheet
			</Button>
			<p
				role='status'
				className='mt-3'
			>
				{message}
			</p>
		</>
	)
}

export default function App() {
	return (
		<OverlayProvider>
			<Example />
		</OverlayProvider>
	)
}
