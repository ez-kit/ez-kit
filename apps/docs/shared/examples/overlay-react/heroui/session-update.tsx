'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { Modal } from '@ez-kit/overlay-react/adapters/heroui'
import { Button } from '@heroui/react'

import type { OverlayViewProps } from '@ez-kit/overlay-react'

type DraftProps = {
	revision: number
	status: string
}

function Example() {
	const overlay = useOverlay()

	function openDraft() {
		const session = overlay.open(
			({ props: { revision, status } }: OverlayViewProps<DraftProps>) => (
				<Modal>
					<Modal.Backdrop>
						<Modal.Container size='sm'>
							<Modal.Dialog>
								<Modal.CloseTrigger />
								<Modal.Header>
									<Modal.Heading>Draft details</Modal.Heading>
								</Modal.Header>
								<Modal.Body>
									<p role='status'>
										Revision {revision} · {status}
									</p>
								</Modal.Body>
								<Modal.Footer>
									<Button
										onPress={() => {
											session.update((current) => ({
												revision: current.revision + 1,
												status: 'Latest details loaded',
											}))
										}}
									>
										Refresh details
									</Button>
								</Modal.Footer>
							</Modal.Dialog>
						</Modal.Container>
					</Modal.Backdrop>
				</Modal>
			),
			{ revision: 1, status: 'Showing saved details' },
		)
	}

	return <Button onPress={openDraft}>Open draft details</Button>
}

export default function App() {
	return (
		<OverlayProvider>
			<Example />
		</OverlayProvider>
	)
}
