'use client'

import { Drawer as BaseDrawer } from '@base-ui/react/drawer'

import { useBaseOverlayProps } from './base-presence'
import { Footer, Header } from './parts'

import type { PartProps } from './parts'
import type { ComponentProps, ReactNode } from 'react'

type DrawerProps = {
	children?: ReactNode
	root?: Omit<ComponentProps<typeof BaseDrawer.Root>, 'open' | 'defaultOpen' | 'children' | 'handle'>
	portal?: PartProps<ComponentProps<typeof BaseDrawer.Portal>>
	overlay?: PartProps<ComponentProps<typeof BaseDrawer.Backdrop>>
	content?: PartProps<ComponentProps<typeof BaseDrawer.Popup>>
}

const sides = { down: 'bottom', up: 'top', left: 'left', right: 'right' } as const

function ManagedDrawer({ children, root, portal, overlay, content }: DrawerProps) {
	const { rootProps, overlayProps, contentProps } = useBaseOverlayProps(root?.onOpenChange, overlay?.ref, content?.ref)
	return (
		<BaseDrawer.Root
			{...root}
			{...rootProps}
		>
			<BaseDrawer.Portal {...portal}>
				<BaseDrawer.Backdrop
					{...overlay}
					{...overlayProps}
					data-ez-shadcn-base-drawer-backdrop=''
				/>
				<BaseDrawer.Viewport data-ez-shadcn-drawer-viewport=''>
					<BaseDrawer.Popup
						{...content}
						{...contentProps}
						data-ez-shadcn-panel={sides[root?.swipeDirection ?? 'down']}
						data-ez-shadcn-base-drawer=''
					>
						<BaseDrawer.Content>{children}</BaseDrawer.Content>
					</BaseDrawer.Popup>
				</BaseDrawer.Viewport>
			</BaseDrawer.Portal>
		</BaseDrawer.Root>
	)
}

export const Drawer = Object.assign(ManagedDrawer, {
	Header,
	Footer,
	Close: BaseDrawer.Close,
	Title: BaseDrawer.Title,
	Description: BaseDrawer.Description,
})
