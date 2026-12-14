'use client'

import { createContext, useContext } from 'react'

import type { ComponentType, ReactNode, Ref } from 'react'

/** Props shared by the kit buttons used in the form examples. */
export type ButtonProps = {
	children: ReactNode
	onClick?: (() => void) | undefined
	onBlur?: () => void
	disabled?: boolean | undefined
	id?: string
	ref?: Ref<HTMLButtonElement>
	className?: string
	'aria-label'?: string
	'aria-pressed'?: boolean
	'data-dragging'?: boolean | undefined
}

/** The one presentational piece a UI kit has to provide for the examples' own controls. */
export type ButtonKit = {
	Button: ComponentType<ButtonProps>
}

const ButtonKitContext = createContext<ButtonKit | null>(null)

function useButtonKit(): ButtonKit {
	const kit = useContext(ButtonKitContext)

	if (kit === null) {
		throw new Error('button kit: none in context. Render the example inside a <ButtonKitProvider />.')
	}

	return kit
}

export function ButtonKitProvider({ kit, children }: { kit: ButtonKit; children: ReactNode }) {
	return <ButtonKitContext.Provider value={kit}>{children}</ButtonKitContext.Provider>
}

/** A non-submitting button, drawn by the active kit. */
export function Button(props: ButtonProps) {
	const { Button: KitButton } = useButtonKit()

	return <KitButton {...props} />
}
