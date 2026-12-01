import { act, render, screen, waitFor } from '@testing-library/react'
import { proxy, useSnapshot } from 'valtio'
import { expect, it, vi } from 'vitest'

import { createContextStore } from '../create-context-store'

import { persist, persistControls, persistStatus } from './index'

import type { PersistBinding, StoredSnapshot } from './index'

it('preserves proxy identity and applies a reactive object source without a write echo', async () => {
	type State = { theme: string; sidebarOpen: boolean }
	let notify: (() => void) | undefined
	let stored: StoredSnapshot<Pick<State, 'theme'>> = { state: { theme: 'dark' } }
	const write = vi.fn((value: typeof stored) => {
		stored = value
	})
	const storage: PersistBinding<Pick<State, 'theme'>> = {
		read: () => stored,
		write,
		remove: () => undefined,
		subscribe(listener) {
			notify = listener
			return () => {
				notify = undefined
			}
		},
	}
	const defaults = { theme: 'light', sidebarOpen: true }
	const context = createContextStore(() =>
		persist(proxy<State>({ ...defaults }), {
			storage,
			partialize: ({ theme }) => ({ theme }),
		}),
	)
	function View() {
		const store = context.useStore()
		const status = useSnapshot(persistStatus(store))
		const { theme, sidebarOpen } = context.useSnapshot()
		return (
			<button
				onClick={() => {
					store.theme = 'blue'
					void persistControls(store).flush()
				}}
			>
				{theme} {String(sidebarOpen)} {status.restore}
			</button>
		)
	}
	const view = render(
		<context.Provider>
			<View />
		</context.Provider>,
	)
	await waitFor(() => expect(screen.getByRole('button')).toHaveTextContent('dark true ready'))
	await act(async () => {
		screen.getByRole('button').click()
		await Promise.resolve()
	})
	expect(stored.state).toEqual({ theme: 'blue' })
	await act(async () => {
		stored = { state: { theme: 'light' } }
		notify?.()
		await Promise.resolve()
	})
	expect(screen.getByRole('button')).toHaveTextContent('light true ready')
	expect(write).toHaveBeenCalledOnce()
	view.unmount()
	expect(notify).toBeUndefined()
})
