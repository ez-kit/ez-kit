'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { Drawer } from '@ez-kit/overlay-react/adapters/shadcn'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open() {
		setMessage('')
		const session = overlay.open<Record<string, never>, boolean>(({ close, resolve }) => (
			<Drawer root={{ direction: 'bottom' }}>
				<Drawer.Handle />
				<Drawer.Header>
					<Drawer.Title className='text-lg font-semibold'>Draft details</Drawer.Title>
					<Drawer.Description>Review the draft before sending it for approval.</Drawer.Description>
				</Drawer.Header>
				<Drawer.Footer>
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
						Approve
					</Button>
				</Drawer.Footer>
			</Drawer>
		))

		const result = await session.result
		if (result.status === 'resolved' && result.value) setMessage('Draft approved')
	}

	return (
		<>
			<Button
				onClick={() => {
					void open()
				}}
			>
				Open Drawer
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
