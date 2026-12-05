'use client'

import { TanStackDevtools } from '@tanstack/react-devtools'
import { formDevtoolsPlugin } from '@tanstack/react-form-devtools/production'
import { z } from 'zod'

import { Form } from 'shared/form/FormKit'

const profileSchema = z.object({
	email: z.email('Enter a valid email address'),
})

const plugins = [formDevtoolsPlugin()]

export function DevtoolsExample() {
	return (
		<div className='min-h-[34rem]'>
			<Form
				formId='profile'
				defaultValues={{ email: 'alex@example.com' }}
				validators={{ onChange: profileSchema }}
			>
				{(form) => (
					<form.TextField
						name='email'
						label='Email'
					/>
				)}
			</Form>
			<TanStackDevtools plugins={plugins} />
		</div>
	)
}
