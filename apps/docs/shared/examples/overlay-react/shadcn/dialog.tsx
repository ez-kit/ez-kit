'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog } from '@/shadcn/overlay-react/radix/overlay'

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open() {
		setMessage('')
		const session = overlay.open<Record<string, never>, boolean>(({ overlay }) => (
			<Dialog>
				<Dialog.Header>
					<Dialog.Title className='text-lg font-semibold'>Save draft?</Dialog.Title>
					<Dialog.Description>Save this draft and continue editing later.</Dialog.Description>
				</Dialog.Header>
				<Dialog.Footer>
					<Button
						variant='outline'
						onClick={() => {
							overlay.close('cancel')
						}}
					>
						Cancel
					</Button>
					<Button
						onClick={() => {
							overlay.resolve(true)
						}}
					>
						Save
					</Button>
				</Dialog.Footer>
			</Dialog>
		))

		const result = await session.result
		if (result.status === 'resolved' && result.value) setMessage('Draft saved')
	}

	return (
		<>
			<Button
				onClick={() => {
					void open()
				}}
			>
				Open Dialog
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
