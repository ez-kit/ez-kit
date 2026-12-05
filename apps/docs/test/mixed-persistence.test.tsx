import { createContextStore as createVaStore } from '@ez-kit/va-store'
import { persist as vaPersist, persistControls } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage as createVaUrl } from '@ez-kit/va-store/persist/url/react-router'
import { createContextStore as createZuStore } from '@ez-kit/zu-store'
import { persist as zuPersist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { proxy } from 'valtio'
import { expect, it } from 'vitest'
import { createStore } from 'zustand/vanilla'

it('shares one router provider between Zustand and Valtio snapshots', async () => {
	const search = createZuStore(() =>
		createStore<{ q: string }>()(zuPersist(() => ({ q: '' }), { storage: createSearchParamsStorage() })),
	)
	const paging = createVaStore(() => vaPersist(proxy({ page: 1 }), { storage: createVaUrl() }))
	function Page() {
		const location = useLocation()
		const navigate = useNavigate()
		const filters = search.useStore()
		const pagination = paging.useStore()
		return (
			<>
				<output>{location.search}</output>
				<p>
					{search.useSelector((s) => s.q)} · {paging.useSnapshot().page}
				</p>
				<button
					type='button'
					onClick={() => {
						filters.setState({ q: 'coats' })
						Object.assign(pagination, { page: 3 })
						void Promise.all([filters.persist.flush(), persistControls(pagination).flush()])
					}}
				>
					Save both
				</button>
				<button
					type='button'
					onClick={() => void navigate('/products?q=shoes&page=4')}
				>
					Open link
				</button>
			</>
		)
	}
	render(
		<MemoryRouter initialEntries={['/products?q=boots&page=2&lang=en']}>
			<ReactRouterPersistProvider>
				<search.Provider>
					<paging.Provider>
						<Page />
					</paging.Provider>
				</search.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	expect(screen.getByText('boots · 2')).toBeInTheDocument()
	await act(async () => {
		screen.getByRole('button', { name: 'Save both' }).click()
		await Promise.resolve()
	})
	expect(screen.getByText('?q=coats&page=3&lang=en')).toBeInTheDocument()
	await act(async () => {
		screen.getByRole('button', { name: 'Open link' }).click()
		await Promise.resolve()
	})
	expect(screen.getByText('shoes · 4')).toBeInTheDocument()
})
