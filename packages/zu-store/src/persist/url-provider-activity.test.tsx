import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { createStore } from 'zustand/vanilla'

import { createStoreCache } from '../store-cache'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist } from './index'

afterEach(() => {
	vi.useRealTimers()
})

it('only connects the active force-mounted cached provider and cancels writes across A → B → A', async () => {
	type State = { page: number }
	const cache = createStoreCache()
	const table = cache.createCachedStore(
		() =>
			createStore<State>()(
				persist(() => ({ page: 1 }), {
					storage: createSearchParamsStorage({
						history: 'push',
						restoreBehavior: 'store',
					}),
					write: { throttleMs: 100 },
				}),
			),
		{ name: 'table' },
	)
	let navigate!: ReturnType<typeof useNavigate>
	function PanelContent({ id }: { id: 'A' | 'B' }) {
		const store = table.useStore()
		const page = table.useSelector((state) => state.page)
		return (
			<>
				<span>
					{id}:{page}
				</span>
				<button
					type='button'
					onClick={() => {
						store.setState({ page: page + 1 })
					}}
				>
					change {id}
				</button>
			</>
		)
	}
	function Tabs() {
		navigate = useNavigate()
		const { pathname, search } = useLocation()
		return (
			<>
				<output aria-label='url'>{search}</output>
				{(['A', 'B'] as const).map((id) => (
					<table.Provider
						key={id}
						id={id}
						persist={{ url: pathname === '/' + id }}
					>
						<PanelContent id={id} />
					</table.Provider>
				))}
			</>
		)
	}
	render(
		<MemoryRouter initialEntries={['/A']}>
			<ReactRouterPersistProvider>
				<cache.Provider>
					<Tabs />
				</cache.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	expect(screen.getByText('A:1')).toBeInTheDocument()
	expect(screen.getByText('B:1')).toBeInTheDocument()

	vi.useFakeTimers()
	// A queues a push write. Deactivating A must invalidate it before its throttle expires.
	act(() => {
		screen.getByRole('button', { name: 'change A' }).click()
	})
	await act(async () => {
		await navigate('/B')
	})
	// The current URL stays as it was. A is still mounted and can be changed while hidden.
	await act(async () => {
		screen.getByRole('button', { name: 'change A' }).click()
		await vi.advanceTimersByTimeAsync(150)
	})
	expect(screen.getByLabelText('url')).toBeEmptyDOMElement()

	// B queues its own push write. A → B → A invalidates B's pending write too.
	await act(async () => {
		screen.getByRole('button', { name: 'change B' }).click()
		await navigate('/A')
	})
	// With the query key absent, the active cached A value is restored into the URL.
	await act(async () => {
		await vi.advanceTimersByTimeAsync(150)
	})
	expect(screen.getByText('?page=3')).toBeInTheDocument()
	expect(screen.getByText('A:3')).toBeInTheDocument()

	// A new edit after reactivation must start a fresh URL write.
	await act(async () => {
		screen.getByRole('button', { name: 'change A' }).click()
		await vi.advanceTimersByTimeAsync(150)
	})
	expect(screen.getByText('?page=4')).toBeInTheDocument()

	// Back skips the empty /A visit because cache restoration used replace.
	await act(async () => {
		await navigate(-1)
	})
	expect(screen.getByText('A:3')).toBeInTheDocument()
	await act(async () => {
		await navigate(-1)
	})
	expect(screen.getByText('B:1')).toBeInTheDocument()
	expect(screen.getByLabelText('url')).toBeEmptyDOMElement()
	await act(async () => {
		await navigate(1)
	})
	expect(screen.getByText('?page=3')).toBeInTheDocument()
	await act(async () => {
		await navigate('/B?page=9')
	})
	expect(screen.getByText('B:9')).toBeInTheDocument()
	expect(screen.getByText('A:3')).toBeInTheDocument()
})
