'use client'

import { useOverlayControls } from '@ez-kit/overlay-react'
import { useOverlayDrawerProps, useOverlayModalProps } from '@ez-kit/overlay-react/adapters/heroui'
import { Button, Drawer, Modal } from '@heroui/react'
import { useId } from 'react'

import type { ReactNode } from 'react'

type ExampleProps = { title: ReactNode; description?: ReactNode; children: ReactNode }

function CloseAction() {
	const { close } = useOverlayControls()
	return (
		<Button
			type='button'
			variant='secondary'
			onPress={() => {
				close('cancel')
			}}
		>
			Close
		</Button>
	)
}

export function ExampleModal({ title, description, children }: ExampleProps) {
	const { backdropProps, containerProps } = useOverlayModalProps()
	const descriptionId = useId()

	return (
		<Modal.Backdrop
			{...backdropProps}
			className=''
			data-overlay-backdrop=''
		>
			<Modal.Container
				{...containerProps}
				data-overlay-content=''
			>
				<Modal.Dialog
					className=''
					{...(description == null ? {} : { 'aria-describedby': descriptionId })}
				>
					<Modal.Header>
						<Modal.Heading>{title}</Modal.Heading>
						{description != null && <p id={descriptionId}>{description}</p>}
					</Modal.Header>
					<Modal.Body>{children}</Modal.Body>
					<Modal.Footer data-testid='overlay-example-footer'>
						<CloseAction />
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	)
}

export function ExampleSheet({ title, description, children }: ExampleProps) {
	const { backdropProps, contentProps, dialogProps } = useOverlayDrawerProps()
	const descriptionId = useId()

	return (
		<Drawer.Backdrop
			{...backdropProps}
			className=''
			data-overlay-backdrop=''
		>
			<Drawer.Content
				{...contentProps}
				placement='right'
				data-overlay-content=''
			>
				<Drawer.Dialog
					{...dialogProps}
					className=''
					{...(description == null ? {} : { 'aria-describedby': descriptionId })}
				>
					<Drawer.Header>
						<Drawer.Heading>{title}</Drawer.Heading>
						{description != null && <p id={descriptionId}>{description}</p>}
					</Drawer.Header>
					<Drawer.Body>{children}</Drawer.Body>
					<Drawer.Footer data-testid='overlay-example-footer'>
						<CloseAction />
					</Drawer.Footer>
				</Drawer.Dialog>
			</Drawer.Content>
		</Drawer.Backdrop>
	)
}
