'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { Modal } from '@ez-kit/overlay-react/adapters/heroui'
import { Button } from '@heroui/react'

import type { OverlayViewProps } from '@ez-kit/overlay-react'

type DraftProps = {
	title: string
	description: string
}

function DraftDialog({ props: { title, description } }: OverlayViewProps<DraftProps>) {
	return (
		<Modal>
			<Modal.Backdrop>
				<Modal.Container size='sm'>
					<Modal.Dialog>
						<Modal.CloseTrigger />
						<Modal.Header>
							<Modal.Heading>{title}</Modal.Heading>
						</Modal.Header>
						<Modal.Body>{description}</Modal.Body>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</Modal>
	)
}

function Example() {
	const overlay = useOverlay()

	return (
		<div className='flex flex-wrap justify-center gap-2'>
			<Button
				onPress={() => {
					overlay.open(DraftDialog, {
						title: 'Release notes',
						description: 'Summarize the changes users will see in the next release.',
					})
				}}
			>
				View release notes
			</Button>
			<Button
				variant='secondary'
				onPress={() => {
					overlay.open(DraftDialog, {
						title: 'Changelog',
						description: 'Record fixes and improvements by version.',
					})
				}}
			>
				View changelog
			</Button>
		</div>
	)
}

export default function App() {
	return (
		<OverlayProvider>
			<Example />
		</OverlayProvider>
	)
}
