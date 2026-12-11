'use client'

import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'

import { useBaseOverlayProps } from '../shared/base-presence'
import { Footer, Header } from '../shared/parts'

import type { PartProps, SheetSide } from '../shared/parts'
import type { ComponentProps, ReactNode } from 'react'

export { Drawer } from '../shared/base-drawer'

type DialogProps = {
	children?: ReactNode
	root?: Omit<ComponentProps<typeof BaseDialog.Root>, 'open' | 'defaultOpen' | 'children' | 'handle'>
	portal?: PartProps<ComponentProps<typeof BaseDialog.Portal>>
	overlay?: PartProps<ComponentProps<typeof BaseDialog.Backdrop>>
	content?: PartProps<ComponentProps<typeof BaseDialog.Popup>>
}

function ManagedDialog({ children, root, portal, overlay, content, side }: DialogProps & { side?: SheetSide }) {
	const { rootProps, overlayProps, contentProps } = useBaseOverlayProps(root?.onOpenChange, overlay?.ref, content?.ref)
	return (
		<BaseDialog.Root
			{...root}
			{...rootProps}
		>
			<BaseDialog.Portal {...portal}>
				<BaseDialog.Backdrop
					{...overlay}
					{...overlayProps}
					data-ez-shadcn-backdrop=''
				/>
				<BaseDialog.Popup
					{...content}
					{...contentProps}
					data-ez-shadcn-panel={side ?? 'dialog'}
				>
					{children}
				</BaseDialog.Popup>
			</BaseDialog.Portal>
		</BaseDialog.Root>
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

const dialogParts = {
	Header,
	Footer,
	Close: BaseDialog.Close,
	Title: BaseDialog.Title,
	Description: BaseDialog.Description,
}

export const Dialog = Object.assign(ManagedDialog, dialogParts)
export const Sheet = Object.assign(ManagedSheet, dialogParts)

type AlertDialogProps = Omit<DialogProps, 'root'> & {
	root?: Omit<ComponentProps<typeof BaseAlertDialog.Root>, 'open' | 'defaultOpen' | 'children' | 'handle'>
}

function ManagedAlertDialog({ children, root, portal, overlay, content }: AlertDialogProps) {
	const { rootProps, overlayProps, contentProps } = useBaseOverlayProps(root?.onOpenChange, overlay?.ref, content?.ref)
	return (
		<BaseAlertDialog.Root
			{...root}
			{...rootProps}
		>
			<BaseAlertDialog.Portal {...portal}>
				<BaseAlertDialog.Backdrop
					{...overlay}
					{...overlayProps}
					data-ez-shadcn-backdrop=''
				/>
				<BaseAlertDialog.Popup
					{...content}
					{...contentProps}
					data-ez-shadcn-panel='dialog'
				>
					{children}
				</BaseAlertDialog.Popup>
			</BaseAlertDialog.Portal>
		</BaseAlertDialog.Root>
	)
}

export const AlertDialog = Object.assign(ManagedAlertDialog, {
	Header,
	Footer,
	Title: BaseAlertDialog.Title,
	Description: BaseAlertDialog.Description,
	Cancel: BaseAlertDialog.Close,
})
