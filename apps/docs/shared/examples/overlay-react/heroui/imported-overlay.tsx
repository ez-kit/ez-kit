'use client'

import { OverlayProvider } from '@ez-kit/overlay-react'
import { Modal } from '@ez-kit/overlay-react/adapters/heroui'
import { Button } from '@heroui/react'

import { overlay } from './overlay-instance'

import type { OverlayViewProps } from '@ez-kit/overlay-react'

function UploadDialog({ props, close }: OverlayViewProps<{ fileName: string }>) {
	return (
		<Modal>
			<Modal.Backdrop>
				<Modal.Container size='sm'>
					<Modal.Dialog>
						<Modal.Header>
							<Modal.Heading>Upload complete</Modal.Heading>
						</Modal.Header>
						<Modal.Body>{props.fileName} is ready to share.</Modal.Body>
						<Modal.Footer>
							<Button
								onPress={() => {
									close()
								}}
							>
								Done
							</Button>
						</Modal.Footer>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</Modal>
	)
}

function showUploadComplete() {
	overlay.open(UploadDialog, { fileName: 'release-notes.pdf' })
}

export default function App() {
	return (
		<OverlayProvider overlay={overlay}>
			<Button onPress={showUploadComplete}>Show upload result</Button>
		</OverlayProvider>
	)
}
