'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { AlertDialog } from '@ez-kit/overlay-react/adapters/heroui'
import { Button } from '@heroui/react'
import { useState } from 'react'

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open() {
		setMessage('')
		const session = overlay.open<Record<string, never>, boolean>(({ overlay }) => (
			<AlertDialog>
				<AlertDialog.Backdrop>
					<AlertDialog.Container>
						<AlertDialog.Dialog>
							<AlertDialog.Header>
								<AlertDialog.Heading>Delete draft?</AlertDialog.Heading>
							</AlertDialog.Header>
							<AlertDialog.Body>This action cannot be undone.</AlertDialog.Body>
							<AlertDialog.Footer>
								<Button
									variant='secondary'
									onPress={() => {
										overlay.close('cancel')
									}}
								>
									Cancel
								</Button>
								<Button
									variant='danger'
									onPress={() => {
										overlay.resolve(true)
									}}
								>
									Delete
								</Button>
							</AlertDialog.Footer>
						</AlertDialog.Dialog>
					</AlertDialog.Container>
				</AlertDialog.Backdrop>
			</AlertDialog>
		))

		const result = await session.result
		if (result.status === 'resolved' && result.value) setMessage('Deletion confirmed')
	}

	return (
		<>
			<Button
				onPress={() => {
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
