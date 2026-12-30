type DotGridProps = {
	className?: string
}

export function DotGrid({ className }: DotGridProps) {
	return (
		<div
			className={className}
			aria-hidden='true'
			style={{
				backgroundImage: 'radial-gradient(circle, var(--pattern-dot) 1px, transparent 1px)',
				backgroundSize: 'calc(7 * var(--spacing))',
				maskImage: 'radial-gradient(ellipse 85% 75% at 50% 0%, currentColor 30%, transparent 100%)',
				WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 0%, currentColor 30%, transparent 100%)',
			}}
		/>
	)
}
