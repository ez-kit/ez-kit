import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'

import App from '../shared/examples/zu-store/persist-url/grid-tabs'

// The browser updates location before React commits the router transition.
async function traverse(direction: 'back' | 'forward') {
	await act(async () => {
		const popped = new Promise<PopStateEvent>((resolve) => {
			window.addEventListener('popstate', resolve, { once: true })
		})
		history[direction]()
		await popped
	})
}

it('restores grid slices through force-mounted tabs, a copied URL and browser history', async () => {
	const columnFilters = JSON.stringify([{ id: 'site', value: 'Berlin' }])
	const pagination = JSON.stringify({ pageIndex: 1, pageSize: 10 })
	const query = new URLSearchParams({ columnFilters, pagination })
	history.replaceState(null, '', '/dashboard/devices?' + query.toString())
	render(<App />)
	expect(await screen.findByText('Device-22')).toBeInTheDocument()
	fireEvent.click(screen.getByRole('tab', { name: 'Switches' }))
	await waitFor(() => {
		expect(location.pathname).toBe('/dashboard/switches')
	})
	expect(location.search).toBe('')
	fireEvent.click(screen.getByRole('tab', { name: 'Devices' }))
	await waitFor(() => {
		expect(location.search).toBe('?' + query.toString())
	})
	expect(await screen.findByText('Device-22')).toBeInTheDocument()
	expect(screen.queryByText('Device-2')).toBeNull()
	fireEvent.click(within(screen.getByRole('columnheader', { name: /Name/ })).getByText('Name'))
	const params = () => new URLSearchParams(location.search)
	await waitFor(() => {
		expect(params().has('sorting')).toBe(true)
	})
	const sorting = params().get('sorting')
	expect(sorting).toBe(JSON.stringify([{ id: 'name', desc: false }]))
	expect(params().get('columnFilters')).toBe(columnFilters)
	expect(params().has('pagination')).toBe(false)
	expect(await screen.findByText('Device-2')).toBeInTheDocument()
	await traverse('back')
	await waitFor(() => {
		expect(params().has('sorting')).toBe(false)
		expect(params().get('pagination')).toBe(pagination)
	})
	expect(await screen.findByText('Device-22')).toBeInTheDocument()
	await traverse('forward')
	await waitFor(() => {
		expect(params().get('sorting')).toBe(sorting)
		expect(params().has('pagination')).toBe(false)
		expect(screen.getByText('Device-2')).toBeInTheDocument()
	})
})

it('keeps the valid grid filter when sibling query fields are malformed or have the wrong root', async () => {
	const query = new URLSearchParams({
		sorting: '{',
		columnFilters: JSON.stringify([{ id: 'site', value: 'Berlin' }]),
		pagination: '[]',
	})
	history.replaceState(null, '', '/dashboard/devices?' + query.toString())
	render(<App />)
	expect(await screen.findByText('Device-20')).toBeInTheDocument()
	expect(screen.queryByText('Device-1')).toBeNull()
})

it('keeps selection in the tab cache across a remount and out of the URL', async () => {
	history.replaceState(null, '', '/dashboard/devices')
	const { rerender } = render(<App />)
	const checkbox = (name: string) => screen.getByRole('checkbox', { name: 'Select row ' + name })
	const selected = () => checkbox('Device-1')
	fireEvent.click(selected())
	expect(selected()).toBeChecked()
	fireEvent.click(screen.getByRole('tab', { name: 'Switches' }))
	await waitFor(() => {
		expect(location.pathname).toBe('/dashboard/switches')
	})
	expect(checkbox('Switch-1')).not.toBeChecked()
	rerender(<App tabs={[]} />)
	expect(screen.queryByText('Device-1')).toBeNull()
	rerender(<App />)
	fireEvent.click(screen.getByRole('tab', { name: 'Devices' }))
	await waitFor(() => {
		expect(selected()).toBeChecked()
	})
	expect(location.search).toBe('')
	fireEvent.click(within(screen.getByRole('columnheader', { name: /Name/ })).getByText('Name'))
	await waitFor(() => {
		expect([...new URLSearchParams(location.search).keys()]).toEqual(['sorting'])
	})
	await traverse('back')
	await waitFor(() => {
		expect(location.search).toBe('')
	})
	expect(selected()).toBeChecked()
})
