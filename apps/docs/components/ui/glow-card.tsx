import type { ReactNode } from 'react'

type GlowCardProps = {
	children: ReactNode
	className?: string
}

export function GlowCard({ children, className }: GlowCardProps) {
	return (
		<div className={`transition-all duration-200 hover:shadow-glow hover:ring-1 hover:ring-primary ${className ?? ''}`}>
			{children}
		</div>
	)
}
