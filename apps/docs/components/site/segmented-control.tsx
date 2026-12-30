type SegmentedControlOption<T extends string> = {
	value: T
	label: string
}

export type SegmentedControlProps<T extends string> = {
	label: string
	options: readonly SegmentedControlOption<T>[]
	value: T
	onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
	return (
		<div
			role='group'
			aria-label={label}
			className='flex gap-1 rounded-lg bg-muted p-1'
		>
			{options.map((option) => (
				<button
					key={option.value}
					type='button'
					aria-pressed={value === option.value}
					onClick={() => {
						onChange(option.value)
					}}
					className='rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-link aria-pressed:shadow-sm'
				>
					{option.label}
				</button>
			))}
		</div>
	)
}
