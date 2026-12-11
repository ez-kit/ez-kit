import type { ComponentProps } from 'react'

export type PartProps<T> = Omit<T, 'children' | 'keepMounted'> & {
	[name: `data-${string}`]: string | number | boolean
}

export type SheetSide = 'left' | 'right' | 'top' | 'bottom'

export function Header(props: ComponentProps<'header'>) {
	return (
		<header
			data-ez-shadcn-header=''
			{...props}
		/>
	)
}

export function Footer(props: ComponentProps<'footer'>) {
	return (
		<footer
			data-ez-shadcn-footer=''
			{...props}
		/>
	)
}
