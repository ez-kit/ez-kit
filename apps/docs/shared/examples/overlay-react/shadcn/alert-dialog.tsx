'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { AlertDialog } from '@ez-kit/overlay-react/adapters/shadcn'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open() {
		setMessage('')
		const session = overlay.open<Record<string, never>, boolean>(({ close, resolve }) => (
			<AlertDialog>
				<AlertDialog.Header>
					<AlertDialog.Title className='text-lg font-semibold'>Delete draft?</AlertDialog.Title>
					<AlertDialog.Description>This action cannot be undone.</AlertDialog.Description>
				</AlertDialog.Header>
				<AlertDialog.Footer>
					<AlertDialog.Cancel asChild>
						<Button
							variant='outline'
							onClick={() => {
								close('cancel')
							}}
						>
							Cancel
						</Button>
					</AlertDialog.Cancel>
					<Button
						variant='destructive'
						onClick={() => {
							resolve(true)
						}}
					>
						Delete
					</Button>
				</AlertDialog.Footer>
			</AlertDialog>
		))

		const result = await session.result
		if (result.status === 'resolved' && result.value) setMessage('Deletion confirmed')
	}

	return (
		<>
			<Button
				onClick={() => {
					void open()
				}}
			>
				Open Alert dialog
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
