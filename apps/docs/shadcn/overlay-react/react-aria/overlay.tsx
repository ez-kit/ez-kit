'use client'

import { useOverlayOpenChange, useOverlayPresence, useOverlayRef } from '@ez-kit/overlay-react/adapters/hooks'
import { Button, Dialog as AriaDialog, Heading, Modal, ModalOverlay, Text } from 'react-aria-components'

import { Footer, Header } from '../shared/parts'

import type { PartProps, SheetSide } from '../shared/parts'
import type { ComponentProps, ReactNode } from 'react'

export { Drawer } from '../shared/base-drawer'

type DialogProps = {
	children?: ReactNode
	overlay?: PartProps<Omit<ComponentProps<typeof ModalOverlay>, 'isOpen' | 'defaultOpen' | 'isEntering' | 'isExiting'>>
	content?: PartProps<Pick<ComponentProps<typeof Modal>, 'className' | 'style' | 'ref' | 'onEnter' | 'onExit'>>
	dialog?: PartProps<Omit<ComponentProps<typeof AriaDialog>, 'role'>>
}

function ManagedDialog({
	children,
	overlay,
	content,
	dialog,
	side,
	role = 'dialog',
}: DialogProps & { side?: SheetSide; role?: 'dialog' | 'alertdialog' }) {
	const lifecycle = useOverlayPresence(1000)
	const onOpenChange = useOverlayOpenChange(lifecycle.onOpenChange, overlay?.onOpenChange)
	const overlayRef = useOverlayRef(lifecycle.backdropRef, overlay?.ref)
	const contentRef = useOverlayRef(lifecycle.contentRef, content?.ref)
	return (
		<ModalOverlay
			{...overlay}
			ref={overlayRef}
			data-ez-shadcn-backdrop=''
			isOpen={lifecycle.isOpen}
			isDismissable={role === 'dialog' && (overlay?.isDismissable ?? true)}
			onOpenChange={onOpenChange}
			shouldCloseOnInteractOutside={(element) => {
				if (!lifecycle.isFrontmost() || overlay?.shouldCloseOnInteractOutside?.(element) === false) return false
				lifecycle.markReason('outside')
				return true
			}}
		>
			<Modal
				{...content}
				ref={contentRef}
				data-ez-shadcn-panel={side ?? 'dialog'}
			>
				<AriaDialog
					{...dialog}
					role={role}
					render={(element, state) => {
						const props: ComponentProps<'section'> = {
							...element,
							onKeyDown(event) {
								element.onKeyDown?.(event)
								if (event.key === 'Escape' && !event.defaultPrevented && lifecycle.isFrontmost()) {
									lifecycle.markReason('escape')
								}
							},
						}
						return dialog?.render?.(props, state) ?? <section {...props} />
					}}
				>
					{children}
				</AriaDialog>
			</Modal>
		</ModalOverlay>
	)
}

function ManagedSheet({ side = 'right', ...props }: DialogProps & { side?: SheetSide }) {
	return (
		<ManagedDialog
			{...props}
			side={side}
		/>
	)
}

function ManagedAlertDialog(props: DialogProps) {
	return (
		<ManagedDialog
			{...props}
			role='alertdialog'
		/>
	)
}

function Title(props: Omit<ComponentProps<typeof Heading>, 'slot'>) {
	return (
		<Heading
			{...props}
			slot='title'
		/>
	)
}

function Description(props: Omit<ComponentProps<typeof Text>, 'slot'>) {
	return (
		<Text
			{...props}
			slot='description'
		/>
	)
}

function Close(props: Omit<ComponentProps<typeof Button>, 'slot'>) {
	return (
		<Button
			{...props}
			slot='close'
		/>
	)
}

const dialogParts = { Header, Footer, Title, Description, Close }

export const Dialog = Object.assign(ManagedDialog, dialogParts)
export const Sheet = Object.assign(ManagedSheet, dialogParts)
export const AlertDialog = Object.assign(ManagedAlertDialog, { Header, Footer, Title, Description, Cancel: Close })
