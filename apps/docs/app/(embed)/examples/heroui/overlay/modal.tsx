'use client'

import { useOverlayControls } from '@ez-kit/overlay-react'
import { AlertDialog, Drawer, Modal } from '@ez-kit/overlay-react/adapters/heroui'
import { Button } from '@heroui/react'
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

export function ExampleModal(props: ExampleProps) {
	return (
		<ExampleSurface
			{...props}
			Surface={Modal}
		/>
	)
}

export function ExampleSheet(props: ExampleProps) {
	return (
		<ExampleSurface
			{...props}
			Surface={Drawer}
		/>
	)
}

export function ExampleAlert(props: ExampleProps) {
	return (
		<ExampleSurface
			{...props}
			Surface={AlertDialog}
		/>
	)
}

function ExampleSurface({
	title,
	description,
	children,
	Surface,
}: ExampleProps & {
	Surface: typeof Modal | typeof Drawer | typeof AlertDialog
}) {
	const descriptionId = useId()
	const backdrop = { 'data-overlay-backdrop': '', className: '' }
	const content = { 'data-overlay-content': '' }
	return (
		<Surface
			{...(Surface === Drawer ? { content: { ...content, placement: 'right' as const } } : { container: content })}
			backdrop={backdrop}
			dialog={{ className: '', ...(description == null ? {} : { 'aria-describedby': descriptionId }) }}
		>
			<Surface.Header>
				<Surface.Heading>{title}</Surface.Heading>
				{description != null && <p id={descriptionId}>{description}</p>}
			</Surface.Header>
			<Surface.Body>{children}</Surface.Body>
			<Surface.Footer data-testid='overlay-example-footer'>
				<CloseAction />
			</Surface.Footer>
		</Surface>
	)
}
