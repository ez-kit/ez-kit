import { cn } from '@/lib/utils'

import { Container } from './container'

import type { HTMLAttributes } from 'react'

export type SectionVariant = 'default' | 'muted' | 'surface'

export type SectionProps = HTMLAttributes<HTMLElement> & {
	variant?: SectionVariant
	containerClassName?: string
}

const VARIANT_CLASS: Record<SectionVariant, string> = {
	default: '',
	muted: 'border-y border-border bg-muted',
	surface: 'border-y border-border bg-surface',
}

export function Section({ variant = 'default', className, containerClassName, children, ...props }: SectionProps) {
	return (
		<section
			className={cn('site-section', VARIANT_CLASS[variant], className)}
			{...props}
		>
			<Container className={containerClassName}>{children}</Container>
		</section>
	)
}
