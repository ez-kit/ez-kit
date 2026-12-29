import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { createStore } from 'zustand/vanilla'

import { createContextStore } from '../create-context-store'

import { createSearchParamsStorage, ReactRouterPersistProvider } from './url/react-router'

import { persist } from './index'

afterEach(() => vi.useRealTimers())

it.each(['x', 'y'])('cancels a throttled write on POP to panel %s with unchanged selected fields', async (panel) => {
	const pageStore = createContextStore(() =>
		createStore<{ page: number }>()(
			persist(() => ({ page: 1 }), {
				storage: createSearchParamsStorage(),
				write: { throttleMs: 100 },
			}),
		),
	)
	let navigate!: ReturnType<typeof useNavigate>
	function Child() {
		const store = pageStore.useStore()
		const page = pageStore.useSelector((state) => state.page)
		return (
			<>
				<output>{page}</output>
				<button
					onClick={() => {
						store.setState({ page: 9 })
					}}
				>
					edit
				</button>
			</>
		)
	}
	function App() {
		navigate = useNavigate()
		const { search } = useLocation()
		return (
			<>
				<output aria-label='search'>{search}</output>
				<pageStore.Provider>
					<Child />
				</pageStore.Provider>
			</>
		)
	}
	vi.useFakeTimers()
	render(
		<MemoryRouter
			initialEntries={['/?panel=' + panel, '/?panel=y']}
			initialIndex={1}
		>
			<ReactRouterPersistProvider>
				<App />
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	await act(async () => {
		await Promise.resolve()
	})
	act(() => {
		screen.getByRole('button', { name: 'edit' }).click()
	})
	await act(async () => {
		await navigate(-1)
	})
	expect(screen.getByText('1')).toBeInTheDocument()
	await act(async () => {
		await vi.advanceTimersByTimeAsync(150)
	})
	expect(screen.getByLabelText('search').textContent).toBe('?panel=' + panel)
	expect(screen.getByText('1')).toBeInTheDocument()
})

it('applies a POP render seed only once when it connects a new Provider', async () => {
	let mergeCalls = 0
	const pageStore = createContextStore(() =>
		createStore<{ page: number }>()(
			persist(() => ({ page: 1 }), {
				storage: createSearchParamsStorage(),
				merge: (value) => {
					mergeCalls += 1
					return value
				},
			}),
		),
	)
	let navigate!: ReturnType<typeof useNavigate>
	function Child() {
		return <output>{pageStore.useSelector((state) => state.page)}</output>
	}
	function App() {
		navigate = useNavigate()
		const { search } = useLocation()
		return search.includes('panel=x') ? (
			<pageStore.Provider>
				<Child />
			</pageStore.Provider>
		) : null
	}
	render(
		<MemoryRouter
			initialEntries={['/?panel=x&page=7', '/?panel=y']}
			initialIndex={1}
		>
			<ReactRouterPersistProvider>
				<App />
			</ReactRouterPersistProvider>
		</MemoryRouter>,
	)
	await act(async () => {
		await navigate(-1)
	})
	expect(await screen.findByText('7')).toBeInTheDocument()
	expect(mergeCalls).toBe(1)
})
