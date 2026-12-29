import { cn } from '@/lib/utils'

import { Surface } from './surface'

import type { HTMLAttributes } from 'react'

export type FeatureCardProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
	number: string
	title: string
	description: string
}

export function FeatureCard({ number, title, description, className, ...props }: FeatureCardProps) {
	return (
		<Surface
			className={cn('flex gap-4 p-4', className)}
			{...props}
		>
			<span className='font-mono text-sm text-link'>{number}</span>
			<div>
				<h3 className='font-semibold'>{title}</h3>
				<p className='mt-1 text-sm text-muted-foreground'>{description}</p>
			</div>
		</Surface>
	)
}
