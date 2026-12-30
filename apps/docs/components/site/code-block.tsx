import { cn } from '@/lib/utils'

export type CodeBlockProps = {
	code: string
	label: string
	className?: string
}

export function CodeBlock({ code, label, className }: CodeBlockProps) {
	return (
		<div
			role='region'
			// Scrollable code regions need keyboard focus for users to scroll them.
			// eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
			tabIndex={0}
			aria-label={label}
			className={cn(
				'max-h-80 overflow-auto type-code focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
				className,
			)}
		>
			<pre>
				<code>{code}</code>
			</pre>
		</div>
	)
}
