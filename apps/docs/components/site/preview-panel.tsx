import { Surface } from '@/components/site/surface'

import type { HTMLAttributes, ReactNode } from 'react'

export type PreviewPanelProps = HTMLAttributes<HTMLDivElement> & {
	title: string
	description?: string
	controls?: ReactNode
	children: ReactNode
}

export function PreviewPanel({ title, description, controls, children, className, ...props }: PreviewPanelProps) {
	return (
		<Surface
			variant='raised'
			className={className}
			{...props}
		>
			<div className='flex flex-wrap items-center justify-between gap-3 border-b border-border px-panel py-3'>
				<div>
					<p className='text-sm font-semibold text-foreground'>{title}</p>
					{description && <p className='text-xs text-muted-foreground'>{description}</p>}
				</div>
				{controls}
			</div>
			{children}
		</Surface>
	)
}
