import { FormScope } from './form-context'

import type { FormElementProps } from './contract'
import type { AnyFormInstance } from './form-context'
import type { ReactNode } from 'react'

type FormShellProps = {
	/** The instance whose `handleSubmit` the `<form>` is wired to, and which the context serves. */
	form: AnyFormInstance
	/** The kit's `<form>` element, or the intrinsic `'form'` when none was passed. */
	FormElement: ((props: FormElementProps) => ReactNode) | 'form'
	children: ReactNode
	renderForm?: boolean | undefined
	elementProps: Omit<FormElementProps, 'onSubmit' | 'children'>
}

/**
 * The `<form>` element itself, wired to one instance.
 *
 * Both modes of `<Form>` end here, so submission behaves identically whether the caller
 * owns the instance or `<Form>` created it.
 */
export function FormShell({ form, FormElement, children, elementProps, renderForm = true }: FormShellProps): ReactNode {
	if (!renderForm) {
		return (
			<FormScope
				form={form}
				submitMode='programmatic'
			>
				{children}
			</FormScope>
		)
	}

	return (
		<FormScope
			form={form}
			submitMode='native'
		>
			<FormElement
				data-form=''
				noValidate
				{...elementProps}
				onSubmit={(event) => {
					// The browser must not navigate, and a nested form's submit must not bubble
					// out to an enclosing one.
					event.preventDefault()
					event.stopPropagation()
					void form.handleSubmit()
				}}
			>
				{children}
			</FormElement>
		</FormScope>
	)
}
