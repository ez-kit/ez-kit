import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Form } from './form'

const CUSTOM_LAYOUT_HEADER_LABEL = 'People'

/**
 * The section heading, found by its `aria-label` rather than a role — a `<header>` nested
 * inside a `<section>` carries no exposed ARIA role of its own (`banner` is reserved for a
 * page-level header), so `getByRole` cannot reach it.
 */
function customLayoutHeader(): HTMLElement {
	const found = document.querySelector<HTMLElement>(`header[aria-label="${CUSTOM_LAYOUT_HEADER_LABEL}"]`)
	if (found === null) throw new Error('expected the custom layout header')
	return found
}

/** First match, or a failure that names the problem — `[0]` alone is possibly-undefined here. */
function first<T>(items: readonly T[]): T {
	const [head] = items
	if (head === undefined) throw new Error('expected at least one match')
	return head
}

describe('the bare primitive through this kit', () => {
	it('renders caller-owned rows with bound fields', async () => {
		const user = userEvent.setup()
		const onSubmit = vi.fn()

		render(
			<Form
				defaultValues={{ people: [{ name: 'Ada' }, { name: 'Grace' }] }}
				onSubmit={({ value }) => {
					onSubmit(value)
				}}
			>
				{(form) => (
					<>
						<form.Array
							name='people'
							newItem={{ name: '' }}
						>
							{({ items, add, canAdd }) => (
								<section>
									<header aria-label={CUSTOM_LAYOUT_HEADER_LABEL}>
										<h3>{CUSTOM_LAYOUT_HEADER_LABEL}</h3>
										<button
											type='button'
											onClick={() => {
												add()
											}}
											disabled={!canAdd}
										>
											Add person
										</button>
									</header>
									{items.map((item) => (
										<div
											key={item.key}
											data-slot='form-array-item'
										>
											<item.TextField
												name='name'
												label={`Name ${String(item.index)}`}
											/>
											<button
												type='button'
												onClick={item.remove}
											>
												Remove person
											</button>
										</div>
									))}
								</section>
							)}
						</form.Array>
						<form.SubmitButton>Save</form.SubmitButton>
					</>
				)}
			</Form>,
		)

		expect(document.querySelectorAll('[data-slot="form-array-item"]')).toHaveLength(2)

		// The caller renders the add button in the section heading.
		await user.click(within(customLayoutHeader()).getByRole('button', { name: 'Add person' }))
		expect(document.querySelectorAll('[data-slot="form-array-item"]')).toHaveLength(3)

		await user.click(first(screen.getAllByRole('button', { name: 'Remove person' })))
		await user.click(screen.getByRole('button', { name: 'Save' }))

		await waitFor(() => {
			expect(onSubmit).toHaveBeenCalledWith({ people: [{ name: 'Grace' }, { name: '' }] })
		})
	})
})
