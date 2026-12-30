'use client'

import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const themes = [
	{ value: 'system', label: 'System', Icon: MonitorIcon },
	{ value: 'light', label: 'Light', Icon: SunIcon },
	{ value: 'dark', label: 'Dark', Icon: MoonIcon },
]

export function DocsThemeSelect() {
	const { theme, setTheme } = useTheme()

	return (
		<Select
			value={theme ?? 'system'}
			onValueChange={setTheme}
		>
			<SelectTrigger
				aria-label='Theme'
				size='sm'
				className='border-border bg-surface px-2 text-foreground'
			>
				<SelectValue />
			</SelectTrigger>
			<SelectContent
				position='popper'
				align='end'
			>
				<SelectGroup>
					{themes.map(({ value, label, Icon }) => (
						<SelectItem
							key={value}
							value={value}
						>
							<Icon aria-hidden='true' />
							<span className='in-data-[slot=select-trigger]:sr-only'>{label}</span>
						</SelectItem>
					))}
				</SelectGroup>
			</SelectContent>
		</Select>
	)
}
