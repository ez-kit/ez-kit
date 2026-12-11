'use client'

import { useOverlayOpenChange } from '@ez-kit/overlay-react/adapters/hooks'

import {
	AlertDialog as ProjectAlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
	Dialog as ProjectDialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import {
	Drawer as ProjectDrawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from '@/components/ui/drawer'
import {
	Sheet as ProjectSheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/sheet'
import { useProjectPresence } from '@/shadcn/overlay-react/shared/project-presence'

import type { OverlaySlot, PartProps } from '@/shadcn/overlay-react/shared/project-presence'
import type { ComponentProps, ElementType, ReactNode } from 'react'

type ManagedRootProps<T> = T extends unknown ? Omit<T, 'open' | 'defaultOpen' | 'children'> : never
type RootOptions<T extends ElementType> = ManagedRootProps<ComponentProps<T>>
type RadixContentOptions = Pick<
	ComponentProps<typeof DialogContent>,
	'ref' | 'onCloseAutoFocus' | 'onEscapeKeyDown' | 'onPointerDownOutside'
>

function useRadixOverlayProps(
	slot: OverlaySlot,
	options: {
		root: Pick<ComponentProps<typeof ProjectDialog>, 'onOpenChange'> | undefined
		content: RadixContentOptions | undefined
	},
) {
	const lifecycle = useProjectPresence(slot, options.content?.ref)
	const onOpenChange = useOverlayOpenChange(lifecycle.onOpenChange, options.root?.onOpenChange)
	const contentProps = {
		ref: lifecycle.ref,
		onCloseAutoFocus(event) {
			options.content?.onCloseAutoFocus?.(event)
			event.preventDefault()
		},
		onEscapeKeyDown(event) {
			options.content?.onEscapeKeyDown?.(event)
			if (event.defaultPrevented) return
			if (lifecycle.isFrontmost()) lifecycle.markReason('escape')
			else event.preventDefault()
		},
		onPointerDownOutside(event) {
			options.content?.onPointerDownOutside?.(event)
			if (event.defaultPrevented) return
			if (lifecycle.isFrontmost()) lifecycle.markReason('outside')
			else event.preventDefault()
		},
	} satisfies RadixContentOptions
	return { rootProps: { open: lifecycle.isOpen, onOpenChange }, contentProps }
}

type AlertDialogProps = {
	children?: ReactNode
	root?: RootOptions<typeof ProjectAlertDialog>
	content?: PartProps<ComponentProps<typeof AlertDialogContent>>
}

function ManagedAlertDialog({ children, root, content }: AlertDialogProps) {
	const { rootProps, contentProps } = useRadixOverlayProps('alert-dialog', { root, content })
	return (
		<ProjectAlertDialog
			{...root}
			{...rootProps}
		>
			<AlertDialogContent
				{...content}
				{...contentProps}
			>
				{children}
			</AlertDialogContent>
		</ProjectAlertDialog>
	)
}

export const AlertDialog = Object.assign(ManagedAlertDialog, {
	Header: AlertDialogHeader,
	Footer: AlertDialogFooter,
	Title: AlertDialogTitle,
	Description: AlertDialogDescription,
	Cancel: AlertDialogCancel,
	Action: AlertDialogAction,
})

type DialogProps = {
	children?: ReactNode
	root?: RootOptions<typeof ProjectDialog>
	content?: PartProps<ComponentProps<typeof DialogContent>>
}

function ManagedDialog({ children, root, content }: DialogProps) {
	const { rootProps, contentProps } = useRadixOverlayProps('dialog', { root, content })
	return (
		<ProjectDialog
			{...root}
			{...rootProps}
		>
			<DialogContent
				{...content}
				{...contentProps}
			>
				{children}
			</DialogContent>
		</ProjectDialog>
	)
}

export const Dialog = Object.assign(ManagedDialog, {
	Header: DialogHeader,
	Footer: DialogFooter,
	Title: DialogTitle,
	Description: DialogDescription,
	Close: DialogClose,
})

type DrawerProps = {
	children?: ReactNode
	root?: RootOptions<typeof ProjectDrawer>
	content?: PartProps<ComponentProps<typeof DrawerContent>>
}

function ManagedDrawer({ children, root, content }: DrawerProps) {
	const { rootProps, contentProps } = useRadixOverlayProps('drawer', { root, content })
	// Vaul opts out of initial focus by default.
	const drawerRoot = { autoFocus: true, ...root, ...rootProps }
	return (
		<ProjectDrawer {...drawerRoot}>
			<DrawerContent
				{...content}
				{...contentProps}
			>
				{children}
			</DrawerContent>
		</ProjectDrawer>
	)
}

export const Drawer = Object.assign(ManagedDrawer, {
	Header: DrawerHeader,
	Footer: DrawerFooter,
	Title: DrawerTitle,
	Description: DrawerDescription,
	Close: DrawerClose,
})

type SheetProps = {
	children?: ReactNode
	root?: RootOptions<typeof ProjectSheet>
	content?: PartProps<ComponentProps<typeof SheetContent>>
	side?: ComponentProps<typeof SheetContent>['side']
}

function ManagedSheet({ children, root, content, side }: SheetProps) {
	const { rootProps, contentProps } = useRadixOverlayProps('sheet', { root, content })
	return (
		<ProjectSheet
			{...root}
			{...rootProps}
		>
			<SheetContent
				{...content}
				{...contentProps}
				{...(side === undefined ? {} : { side })}
			>
				{children}
			</SheetContent>
		</ProjectSheet>
	)
}

export const Sheet = Object.assign(ManagedSheet, {
	Header: SheetHeader,
	Footer: SheetFooter,
	Title: SheetTitle,
	Description: SheetDescription,
	Close: SheetClose,
})
