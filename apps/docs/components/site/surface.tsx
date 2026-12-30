import { cn } from '@/lib/utils'

import type { HTMLAttributes } from 'react'

export type SurfaceVariant = 'default' | 'raised' | 'interactive'

export type SurfaceProps = HTMLAttributes<HTMLDivElement> & {
	variant?: SurfaceVariant
}

export const SURFACE_VARIANT_CLASS: Record<SurfaceVariant, string> = {
	default: 'rounded-xl border border-border bg-surface',
	raised: 'surface-panel',
	interactive:
		'group rounded-2xl border border-border bg-surface transition-[border-color,box-shadow,translate] duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-glow motion-reduce:transform-none motion-reduce:transition-none',
}

export function Surface({ variant = 'default', className, ...props }: SurfaceProps) {
	return (
		<div
			className={cn(SURFACE_VARIANT_CLASS[variant], className)}
			{...props}
		/>
	)
}
