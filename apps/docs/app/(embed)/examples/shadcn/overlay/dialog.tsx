'use client'

import { useOverlayControls } from '@ez-kit/overlay-react'

import { AlertDialog, Dialog, Drawer, Sheet } from '@/shadcn/overlay-react/radix/overlay'

import type { ReactNode } from 'react'

type ExampleProps = { title: ReactNode; description?: ReactNode; children: ReactNode }

export function ExampleModal(props: ExampleProps) {
	return (
		<ExampleDialog
			{...props}
			Surface={Dialog}
		/>
	)
}

export function ExampleSheet(props: ExampleProps) {
	return (
		<ExampleDialog
			{...props}
			Surface={Sheet}
		/>
	)
}

export function ExampleAlert(props: ExampleProps) {
	return (
		<ExampleDialog
			{...props}
			Surface={AlertDialog}
		/>
	)
}

export function ExampleDrawer(props: ExampleProps) {
	return (
		<ExampleDialog
			{...props}
			Surface={Drawer}
		/>
	)
}

function ExampleDialog({
	title,
	description,
	children,
	Surface,
}: ExampleProps & {
	Surface: typeof Dialog | typeof Sheet | typeof AlertDialog | typeof Drawer
}) {
	const { close } = useOverlayControls()
	const overlay = { 'data-overlay-backdrop': '' }
	const content = {
		'data-overlay-content': '',
		...(description == null ? { 'aria-describedby': undefined } : {}),
	}
	const closeButton = (
		<button
			type='button'
			onClick={() => {
				close('cancel')
			}}
		>
			Close
		</button>
	)
	return (
		<Surface
			overlay={overlay}
			content={content}
		>
			<Surface.Title className='text-lg font-semibold'>{title}</Surface.Title>
			{description != null && <Surface.Description>{description}</Surface.Description>}
			{children}
			<footer
				className='flex justify-end'
				data-testid='overlay-example-footer'
			>
				{Surface === AlertDialog ? <AlertDialog.Cancel asChild>{closeButton}</AlertDialog.Cancel> : closeButton}
			</footer>
		</Surface>
	)
}
