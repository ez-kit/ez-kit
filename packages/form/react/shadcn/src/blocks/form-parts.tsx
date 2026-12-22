import { useFormContext } from '@ez-kit/form-react'

import { Button as ButtonPrimitive } from '@form-shadcn/components/ui/button'
import { cn } from '@form-shadcn/lib/utils'

import type { ArrayButtonProps, FormElementProps, SubmitButtonProps } from '@ez-kit/form-react'
import type { ReactNode } from 'react'

/** The form-level parts of the shadcn kit: the `<form>` element and the submit button. */

export function FormElement({ className, children, ...props }: FormElementProps): ReactNode {
	return (
		<form
			className={cn('grid gap-4', className)}
			{...props}
		>
			{children}
		</form>
	)
}

export function ArrayButton({ children, onClick, disabled }: ArrayButtonProps): ReactNode {
	return (
		<ButtonPrimitive
			type='button'
			variant='outline'
			size='sm'
			onClick={onClick}
			disabled={disabled}
		>
			{children}
		</ButtonPrimitive>
	)
}

/**
 * The kit's submit button, built on `form.Submit` and reading the form from context, so the same
 * component works as `form.SubmitButton` and as a plain `<SubmitButton />`.
 *
 * In programmatic mode the button submits the context form directly. In native mode the
 * browser submits the button's HTML form owner. A button without an owner submits the
 * context form directly.
 */
export function SubmitButton({ children, disabled }: SubmitButtonProps): ReactNode {
	const form = useFormContext()
	return (
		<form.Submit>
			{({ canSubmit, isSubmitting, submit, submitMode }) => (
				<ButtonPrimitive
					data-slot='form-submit'
					type={submitMode === 'programmatic' ? 'button' : 'submit'}
					disabled={disabled === true || !canSubmit || isSubmitting}
					onClick={(event) => {
						if (submitMode === 'programmatic' || event.currentTarget.form === null) void submit()
					}}
				>
					{children}
				</ButtonPrimitive>
			)}
		</form.Submit>
	)
}
