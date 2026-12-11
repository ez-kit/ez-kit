'use client'

import { useOverlayOpenChange, useOverlayRef } from '@ez-kit/overlay-react/adapters/hooks'
import { useCallback, useRef } from 'react'

import {
	AlertDialog as ProjectAlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/react-aria/alert-dialog'
import {
	Dialog as ProjectDialog,
	DialogClose,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/react-aria/dialog'
import {
	Drawer as ProjectDrawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from '@/components/ui/react-aria/drawer'
import {
	Sheet as ProjectSheet,
	SheetClose,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/react-aria/sheet'

import { useBaseOverlayProps } from '../shared/base-presence'
import { useProjectPresence } from '../shared/project-presence'

import type { OverlaySlot, PartProps } from '../shared/project-presence'
import type { ComponentProps, ElementType, ReactNode } from 'react'

type RootOptions<T extends ElementType> = PartProps<
	Omit<ComponentProps<T>, 'isOpen' | 'defaultOpen' | 'isEntering' | 'isExiting'>
>
type AriaOptions = Pick<ComponentProps<typeof ProjectDialog>, 'onOpenChange' | 'shouldCloseOnInteractOutside'>

function useAriaOverlayProps(slot: OverlaySlot, options: AriaOptions | undefined) {
	const lifecycle = useProjectPresence<HTMLSpanElement>(slot)
	const escape = useRef<KeyboardEvent | undefined>(undefined)
	const markerRef = useCallback((node: HTMLSpanElement | null) => {
		const content = node?.closest('[data-slot$="-content"]')
		const onKeyDown = (event: Event) => {
			const key = event as KeyboardEvent
			if (key.key !== 'Escape' || key.repeat || key.isComposing) return
			escape.current = key
			setTimeout(() => {
				if (escape.current === key) escape.current = undefined
			}, 0)
		}
		content?.addEventListener('keydown', onKeyDown, true)
		return () => content?.removeEventListener('keydown', onKeyDown, true)
	}, [])
	const ref = useOverlayRef(lifecycle.ref, markerRef)
	const onOpenChange = useOverlayOpenChange((open) => {
		if (!open && escape.current) lifecycle.markReason('escape')
		escape.current = undefined
		lifecycle.onOpenChange(open)
	}, options?.onOpenChange)

	return {
		ref,
		rootProps: {
			isOpen: lifecycle.isOpen,
			onOpenChange,
			shouldCloseOnInteractOutside(element: Element) {
				if (!lifecycle.isFrontmost() || options?.shouldCloseOnInteractOutside?.(element) === false) return false
				lifecycle.markReason('outside')
				return true
			},
		},
	}
}

type AlertDialogProps = {
	children?: ReactNode
	content?: RootOptions<typeof ProjectAlertDialog>
}

function ManagedAlertDialog({ children, content }: AlertDialogProps) {
	const { ref, rootProps } = useAriaOverlayProps('alert-dialog', content)
	return (
		<ProjectAlertDialog
			{...content}
			{...rootProps}
		>
			<span
				hidden
				ref={ref}
			/>
			{children}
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
	content?: RootOptions<typeof ProjectDialog>
}

function ManagedDialog({ children, content }: DialogProps) {
	const { ref, rootProps } = useAriaOverlayProps('dialog', content)
	return (
		<ProjectDialog
			{...content}
			{...rootProps}
		>
			<span
				hidden
				ref={ref}
			/>
			{children}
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

type SheetProps = {
	children?: ReactNode
	content?: RootOptions<typeof ProjectSheet>
	side?: ComponentProps<typeof ProjectSheet>['side']
}

function ManagedSheet({ children, content, side }: SheetProps) {
	const { ref, rootProps } = useAriaOverlayProps('sheet', content)
	return (
		<ProjectSheet
			{...content}
			{...rootProps}
			{...(side === undefined ? {} : { side })}
		>
			<span
				hidden
				ref={ref}
			/>
			{children}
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
