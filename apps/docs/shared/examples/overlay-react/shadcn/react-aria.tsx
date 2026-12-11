'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { AlertDialog, Dialog, Drawer, Sheet } from '@/shadcn/overlay-react/react-aria/overlay'

const views = { Dialog, AlertDialog, Sheet, Drawer }
type OverlayName = keyof typeof views
const names: OverlayName[] = ['Dialog', 'AlertDialog', 'Sheet', 'Drawer']

function Example() {
	const overlay = useOverlay()
	const [message, setMessage] = useState('')

	async function open(name: OverlayName) {
		const View = views[name]
		setMessage('')
		const session = overlay.open<{ name: OverlayName }, true>(
			({ props, close, resolve }) => (
				<View>
					<View.Header>
						<View.Title className='text-lg font-semibold'>{props.name} demo</View.Title>
						<View.Description>Confirm this action or close the overlay to try another one.</View.Description>
					</View.Header>
					<View.Footer className='mt-4'>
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
							Confirm
						</Button>
					</View.Footer>
				</View>
			),
			{ name },
		)

		const result = await session.result
		await session.closed
		setMessage(result.status === 'resolved' ? `${name} confirmed` : `${name} closed (${result.reason})`)
	}

	return (
		<>
			<div className='flex flex-wrap justify-center gap-2'>
				{names.map((name) => (
					<Button
						key={name}
						onClick={() => {
							void open(name)
						}}
					>
						Open {name}
					</Button>
				))}
			</div>
			<p
				role='status'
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
