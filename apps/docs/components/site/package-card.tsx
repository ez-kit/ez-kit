import Link from 'next/link'

import { cn } from '@/lib/utils'

import { SURFACE_VARIANT_CLASS } from './surface'

import type { HTMLAttributes, ReactNode } from 'react'

export type PackageCardLink = { label: string; href: string }

export type PackageCardProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
	tag: string
	number: string
	name: string
	description: string
	art: ReactNode
	links: readonly PackageCardLink[]
}

export function PackageCard({ tag, number, name, description, art, links, className, ...props }: PackageCardProps) {
	return (
		<article
			className={cn(SURFACE_VARIANT_CLASS.interactive, 'flex min-h-52 flex-col p-panel', className)}
			{...props}
		>
			<div className='flex justify-between text-xs font-semibold tracking-wider text-link'>
				<span>{tag}</span>
				<span
					aria-hidden='true'
					className='text-muted-foreground'
				>
					{number}
				</span>
			</div>
			<div className='mt-5 overflow-hidden rounded-xl transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none'>
				{art}
			</div>
			<h3 className='mt-6 type-subheading text-foreground'>{name}</h3>
			<p className='mt-2 flex-1 type-small text-muted-foreground'>{description}</p>
			<div className='mt-5 flex flex-wrap gap-x-5 gap-y-2'>
				{links.map((link) => (
					<Link
						key={link.href}
						href={link.href}
						className='rounded-sm text-sm font-semibold text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link'
					>
						{link.label} <span aria-hidden='true'>→</span>
					</Link>
				))}
			</div>
		</article>
	)
}
