'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { useState } from 'react'

import { Button } from '@/components/ui/react-aria/button'
import { AlertDialog, Dialog, Drawer, Sheet } from '@/shadcn/overlay-react/react-aria/overlay'

const views = { Dialog, AlertDialog, Sheet, Drawer }
type OverlayName = keyof typeof views
const names: OverlayName[] = ['Dialog', 'AlertDialog', 'Sheet', 'Drawer']

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')
	const [closed, setClosed] = useState(false)

	async function open(name: OverlayName) {
		const View = views[name]
		setMessage('')
		setClosed(false)
		const session = overlay.open<{ name: OverlayName }, true>(
			({ name, overlay }) => (
				<View>
					<View.Header>
						<View.Title className='text-lg font-semibold'>{name} demo</View.Title>
						<View.Description>Confirm this action or close the overlay to try another one.</View.Description>
					</View.Header>
					<View.Footer className='mt-4'>
						<Button
							variant='outline'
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
							Confirm
						</Button>
					</View.Footer>
				</View>
			),
			{ name },
		)

		const result = await session.result
		setMessage(result.status === 'resolved' ? `${name} confirmed` : `${name} closed (${result.reason})`)
		await session.closed
		setClosed(true)
	}

	return (
		<>
			<div className='flex flex-wrap justify-center gap-2'>
				{names.map((name) => (
					<Button
						key={name}
						onPress={() => {
							void open(name)
						}}
					>
						Open {name}
					</Button>
				))}
			</div>
			<p
				role='status'
				data-overlay-exit={closed ? 'closed' : 'pending'}
				className='mt-3 min-h-6'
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
