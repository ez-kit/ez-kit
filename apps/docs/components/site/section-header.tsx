import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

export type SectionHeaderProps = {
	eyebrow?: ReactNode
	title: ReactNode
	description?: ReactNode
	className?: string
	align?: 'start' | 'center'
	layout?: 'stacked' | 'split'
	reveal?: boolean
}

export function SectionHeader({
	eyebrow,
	title,
	description,
	className,
	align = 'start',
	layout = 'stacked',
	reveal = false,
}: SectionHeaderProps) {
	const revealProps = reveal ? { 'data-reveal': 'scroll' as const } : {}
	const stepProps = (step: number) => (reveal ? { 'data-reveal-step': step } : {})
	return (
		<header className={cn(layout === 'stacked' && 'max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
			{eyebrow != null && (
				<p
					{...revealProps}
					className='type-eyebrow text-link'
				>
					{eyebrow}
				</p>
			)}
			<div
				className={cn(
					layout === 'split' && 'flex flex-wrap items-end justify-between gap-4',
					layout === 'split' && eyebrow != null && 'mt-4',
				)}
			>
				<h2
					{...revealProps}
					{...stepProps(1)}
					className={cn(
						layout === 'stacked' && eyebrow != null && 'mt-4',
						'max-w-2xl type-title text-foreground',
						align === 'center' && 'mx-auto',
					)}
				>
					{title}
				</h2>
				{description != null && (
					<p
						{...revealProps}
						{...stepProps(eyebrow != null ? 2 : 1)}
						className={cn(
							layout === 'split' ? 'type-small' : 'type-body',
							'text-muted-foreground',
							layout === 'stacked' && 'mt-4',
							layout === 'split' && 'max-w-xs',
						)}
					>
						{description}
					</p>
				)}
			</div>
		</header>
	)
}
