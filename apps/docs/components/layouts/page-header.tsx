import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

type PageHeaderProps = {
	title: ReactNode
	children?: ReactNode
	titleClassName?: string
}

export function PageHeader({ title, children, titleClassName }: PageHeaderProps) {
	return (
		<header>
			<h1 className={cn('type-title', titleClassName)}>{title}</h1>
			{children && (
				<div className='mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm text-fd-muted-foreground'>
					{children}
				</div>
			)}
		</header>
	)
}
