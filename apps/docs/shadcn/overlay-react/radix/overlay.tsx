'use client'

import { useOverlayOpenChange, useOverlayPresence, useOverlayRef } from '@ez-kit/overlay-react/adapters/hooks'
import { AlertDialog as RadixAlertDialog, Dialog as RadixDialog } from 'radix-ui'
import { Drawer as VaulDrawer } from 'vaul'

import type { ComponentProps, ReactNode } from 'react'

type RootOptions = Pick<ComponentProps<typeof RadixDialog.Root>, 'onOpenChange'>
type OverlayOptions = Pick<ComponentProps<typeof RadixDialog.Overlay>, 'ref'>
type ContentOptions = Pick<
	ComponentProps<typeof RadixDialog.Content>,
	'ref' | 'onCloseAutoFocus' | 'onEscapeKeyDown' | 'onPointerDownOutside'
>

export function useOverlayDialogProps(options?: {
	root?: RootOptions
	overlay?: OverlayOptions
	content?: ContentOptions
}) {
	const lifecycle = useOverlayPresence(1000)
	const onOpenChange = useOverlayOpenChange(lifecycle.onOpenChange, options?.root?.onOpenChange)
	const overlayRef = useOverlayRef(lifecycle.backdropRef, options?.overlay?.ref)
	const contentRef = useOverlayRef(lifecycle.contentRef, options?.content?.ref)
	const contentProps = {
		ref: contentRef,
		onCloseAutoFocus(event) {
			options?.content?.onCloseAutoFocus?.(event)
			event.preventDefault()
		},
		onEscapeKeyDown(event) {
			options?.content?.onEscapeKeyDown?.(event)
			if (event.defaultPrevented) return
			if (lifecycle.isFrontmost()) lifecycle.markReason('escape')
			else event.preventDefault()
		},
		onPointerDownOutside(event) {
			options?.content?.onPointerDownOutside?.(event)
			if (event.defaultPrevented) return
			if (lifecycle.isFrontmost()) lifecycle.markReason('outside')
			else event.preventDefault()
		},
	} satisfies ContentOptions
	return {
		rootProps: { open: lifecycle.isOpen, onOpenChange },
		overlayProps: { ref: overlayRef },
		contentProps,
	}
}

type PortalOptions = Pick<ComponentProps<typeof RadixDialog.Portal>, 'container'>
type DataAttributes = { [name: `data-${string}`]: string | number | boolean }
type PartProps<T> = Omit<T, 'children' | 'forceMount'> & DataAttributes
type DialogProps = {
	children?: ReactNode
	root?: RootOptions
	portal?: PortalOptions
	overlay?: PartProps<ComponentProps<typeof RadixDialog.Overlay>>
	content?: PartProps<ComponentProps<typeof RadixDialog.Content>>
}

function ManagedDialog({ children, side, ...options }: DialogProps & { side?: 'left' | 'right' | 'top' | 'bottom' }) {
	const { rootProps, overlayProps, contentProps } = useOverlayDialogProps(options)
	return (
		<RadixDialog.Root {...rootProps}>
			<RadixDialog.Portal {...options.portal}>
				<RadixDialog.Overlay
					{...options.overlay}
					{...overlayProps}
					data-ez-shadcn-backdrop=''
				/>
				<RadixDialog.Content
					{...options.content}
					{...contentProps}
					data-ez-shadcn-panel={side ?? 'dialog'}
				>
					{children}
				</RadixDialog.Content>
			</RadixDialog.Portal>
		</RadixDialog.Root>
	)
}

function Header(props: ComponentProps<'header'>) {
	return (
		<header
			data-ez-shadcn-header=''
			{...props}
		/>
	)
}

function Footer(props: ComponentProps<'footer'>) {
	return (
		<footer
			data-ez-shadcn-footer=''
			{...props}
		/>
	)
}

const layoutParts = { Header, Footer }

const dialogParts = {
	...layoutParts,
	Close: RadixDialog.Close,
	Title: RadixDialog.Title,
	Description: RadixDialog.Description,
}

export const Dialog = /* @__PURE__ */ Object.assign(ManagedDialog, dialogParts)

function ManagedSheet({ side = 'right', ...props }: ComponentProps<typeof ManagedDialog>) {
	return (
		<ManagedDialog
			{...props}
			side={side}
		/>
	)
}

export const Sheet = /* @__PURE__ */ Object.assign(ManagedSheet, dialogParts)

type AlertDialogProps = Omit<DialogProps, 'overlay' | 'content'> & {
	overlay?: PartProps<ComponentProps<typeof RadixAlertDialog.Overlay>>
	content?: PartProps<ComponentProps<typeof RadixAlertDialog.Content>>
}

function ManagedAlertDialog({ children, ...options }: AlertDialogProps) {
	const { rootProps, overlayProps, contentProps } = useOverlayDialogProps(options)
	return (
		<RadixAlertDialog.Root {...rootProps}>
			<RadixAlertDialog.Portal {...options.portal}>
				<RadixAlertDialog.Overlay
					{...options.overlay}
					{...overlayProps}
					data-ez-shadcn-backdrop=''
				/>
				<RadixAlertDialog.Content
					{...options.content}
					{...contentProps}
					data-ez-shadcn-panel='dialog'
				>
					{children}
				</RadixAlertDialog.Content>
			</RadixAlertDialog.Portal>
		</RadixAlertDialog.Root>
	)
}

export const AlertDialog = /* @__PURE__ */ Object.assign(ManagedAlertDialog, {
	...layoutParts,
	Action: RadixAlertDialog.Action,
	Title: RadixAlertDialog.Title,
	Description: RadixAlertDialog.Description,
	Cancel: RadixAlertDialog.Cancel,
})

type DrawerProps = Omit<DialogProps, 'root' | 'overlay' | 'content'> & {
	root?: ComponentProps<typeof VaulDrawer.Root> & {
		open?: never
		defaultOpen?: never
		children?: never
		modal?: never
		nested?: never
	}
	overlay?: PartProps<ComponentProps<typeof VaulDrawer.Overlay>>
	content?: PartProps<ComponentProps<typeof VaulDrawer.Content>>
}

function ManagedDrawer({ children, ...options }: DrawerProps) {
	const { rootProps, overlayProps, contentProps } = useOverlayDialogProps(options)
	// Vaul opts out of Radix's open focus by default.
	const root = { autoFocus: true, ...options.root, ...rootProps }
	return (
		<VaulDrawer.Root {...root}>
			<VaulDrawer.Portal {...options.portal}>
				<VaulDrawer.Overlay
					{...options.overlay}
					{...overlayProps}
					data-ez-shadcn-drawer-backdrop=''
				/>
				<VaulDrawer.Content
					{...options.content}
					{...contentProps}
					data-ez-shadcn-panel='drawer'
				>
					{children}
				</VaulDrawer.Content>
			</VaulDrawer.Portal>
		</VaulDrawer.Root>
	)
}

export const Drawer: typeof ManagedDrawer &
	typeof layoutParts & {
		Close: typeof VaulDrawer.Close
		Title: typeof VaulDrawer.Title
		Description: typeof VaulDrawer.Description
		Handle: typeof VaulDrawer.Handle
	} = /* @__PURE__ */ Object.assign(ManagedDrawer, {
	...layoutParts,
	Close: VaulDrawer.Close,
	Title: VaulDrawer.Title,
	Description: VaulDrawer.Description,
	Handle: VaulDrawer.Handle,
})
