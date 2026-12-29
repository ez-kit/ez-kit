import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { it, expect } from 'vitest'

import ValtioExample from '../shared/examples/va-store/persist-navigation'
import ZustandExample from '../shared/examples/zu-store/persist-navigation'

it.each([
	['zu-store', ZustandExample],
	['va-store', ValtioExample],
] as const)('shows pending, confirmed and cancelled writes in the %s preview', async (_, Preview) => {
	render(<Preview />)
	async function click(name: string) {
		fireEvent.click(await screen.findByRole('button', { name }))
	}
	async function check(page: number, write: string, urlPage = page) {
		await waitFor(() => {
			expect(screen.getByText('Current URL', { exact: false })).toHaveTextContent('/products?page=' + String(urlPage))
			expect(screen.getByText(/Page \d+ · Write/)).toHaveTextContent(
				'Page ' + String(page) + ' · Write ' + write + ' · Dirty ' + String(write !== 'idle'),
			)
		})
	}
	await check(1, 'idle')
	await click('Next page')
	await check(2, 'pending', 1)
	await click('Allow')
	await check(2, 'idle')
	await click('Back')
	await check(1, 'idle')
	await click('Forward')
	await check(2, 'idle')
	await click('Next page')
	await click('Cancel')
	await check(3, 'error', 2)
	await click('Back')
	await check(1, 'idle')
})
