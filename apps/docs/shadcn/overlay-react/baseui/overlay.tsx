'use client'

import {
	AlertDialog as ProjectAlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/baseui/alert-dialog'
import {
	Dialog as ProjectDialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/baseui/dialog'
import {
	Drawer as ProjectDrawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from '@/components/ui/baseui/drawer'
import {
	Sheet as ProjectSheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/baseui/sheet'

import { useBaseOverlayProps } from '../shared/base-presence'

import type { PartProps } from '../shared/project-presence'
import type { ComponentProps, ReactNode } from 'react'

type AlertDialogProps = {
	children?: ReactNode
	root?: Omit<ComponentProps<typeof ProjectAlertDialog>, 'open' | 'defaultOpen' | 'children' | 'handle' | 'actionsRef'>
	content?: PartProps<ComponentProps<typeof AlertDialogContent>>
}

function ManagedAlertDialog({ children, root, content }: AlertDialogProps) {
	const { rootProps, contentProps } = useBaseOverlayProps('alert-dialog', root?.onOpenChange, content?.ref)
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
	root?: Omit<ComponentProps<typeof ProjectDialog>, 'open' | 'defaultOpen' | 'children' | 'handle' | 'actionsRef'>
	content?: PartProps<ComponentProps<typeof DialogContent>>
}

function ManagedDialog({ children, root, content }: DialogProps) {
	const { rootProps, contentProps } = useBaseOverlayProps('dialog', root?.onOpenChange, content?.ref)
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
	root?: Omit<ComponentProps<typeof ProjectDrawer>, 'open' | 'defaultOpen' | 'children' | 'handle' | 'actionsRef'>
	content?: PartProps<ComponentProps<typeof DrawerContent>>
}

function ManagedDrawer({ children, root, content }: DrawerProps) {
	const { rootProps, contentProps } = useBaseOverlayProps('drawer', root?.onOpenChange, content?.ref)
	return (
		<ProjectDrawer
			{...root}
			{...rootProps}
		>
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
	root?: Omit<ComponentProps<typeof ProjectSheet>, 'open' | 'defaultOpen' | 'children' | 'handle' | 'actionsRef'>
	content?: PartProps<ComponentProps<typeof SheetContent>>
	side?: ComponentProps<typeof SheetContent>['side']
}

function ManagedSheet({ children, root, content, side }: SheetProps) {
	const { rootProps, contentProps } = useBaseOverlayProps('sheet', root?.onOpenChange, content?.ref)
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
