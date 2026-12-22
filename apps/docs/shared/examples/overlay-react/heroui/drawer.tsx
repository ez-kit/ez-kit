'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { Drawer } from '@ez-kit/overlay-react/adapters/heroui'
import { Button } from '@heroui/react'
import { useState } from 'react'

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open() {
		setMessage('')
		const session = overlay.open<Record<string, never>, boolean>(({ overlay }) => (
			<Drawer>
				<Drawer.Backdrop>
					<Drawer.Content placement='right'>
						<Drawer.Dialog>
							<Drawer.CloseTrigger />
							<Drawer.Handle />
							<Drawer.Header>
								<Drawer.Heading>Draft details</Drawer.Heading>
							</Drawer.Header>
							<Drawer.Body>Review the draft before sending it for approval.</Drawer.Body>
							<Drawer.Footer>
								<Button
									variant='secondary'
									onPress={() => {
										overlay.close('cancel')
									}}
								>
									Cancel
								</Button>
								<Button
									onPress={() => {
										overlay.resolve(true)
									}}
								>
									Approve
								</Button>
							</Drawer.Footer>
						</Drawer.Dialog>
					</Drawer.Content>
				</Drawer.Backdrop>
			</Drawer>
		))

		const result = await session.result
		if (result.status === 'resolved' && result.value) setMessage('Draft approved')
	}

	return (
		<>
			<Button
				onPress={() => {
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
