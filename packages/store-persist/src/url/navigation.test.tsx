import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { useRouterQueryPort } from './use-router-query-port'

import type { ReactNode } from 'react'

describe('React Router navigation ownership', () => {
	it('React Router preserves fragments, foreign params and application object state on own acknowledgements', async () => {
		function Wrapper({ children }: { children: ReactNode }) {
			return (
				<MemoryRouter
					initialEntries={[
						{ pathname: '/page', search: '?foreign=keep', hash: '#details', state: { selected: 'tab' } },
					]}
				>
					{children}
				</MemoryRouter>
			)
		}
		const view = renderHook(() => ({ adapter: useRouterQueryPort(), location: useLocation() }), {
			wrapper: Wrapper,
		})
		const port = view.result.current.adapter.port
		const onNavigate = vi.fn()
		const unsubscribe = port.subscribe(onNavigate)
		await act(async () => {
			await port.set(new Map([['q', 'older']]))
		})
		expect(view.result.current.location.hash).toBe('#details')
		expect(view.result.current.location.state).toMatchObject({ selected: 'tab' })
		expect(port.get().get('q')).toBe('older')
		await act(async () => {
			await port.set(new Map([['q', 'newer']]))
		})
		expect(port.get().get('q')).toBe('newer')
		expect(port.get().get('foreign')).toBe('keep')
		expect(onNavigate).not.toHaveBeenCalled()
		unsubscribe()
	})

	it.each([
		{ replace: false, pathname: '/page' },
		{ replace: true, pathname: '/page' },
		{ replace: false, pathname: '/other' },
		{ replace: true, pathname: '/other' },
	])(
		'React Router external navigation to a pending query cancels newer intent ($pathname, replace=$replace)',
		async ({ replace, pathname }) => {
			function Wrapper({ children }: { children: ReactNode }) {
				return <MemoryRouter initialEntries={['/page?foreign=keep#details']}>{children}</MemoryRouter>
			}
			const view = renderHook(
				() => ({ adapter: useRouterQueryPort(), location: useLocation(), navigate: useNavigate() }),
				{ wrapper: Wrapper },
			)
			const port = view.result.current.adapter.port
			const onNavigate = vi.fn()
			const unsubscribe = port.subscribe(onNavigate)
			await act(async () => {
				const older = port.set(new Map([['q', 'older']]))
				const newer = port.set(new Map([['q', 'newer']]))
				const cancelled = Promise.allSettled([older, newer])
				await view.result.current.navigate(`${pathname}?foreign=keep&q=older#details`, { replace })
				expect((await cancelled).map((r) => r.status)).toEqual(['rejected', 'rejected'])
			})
			expect(view.result.current.location.pathname).toBe(pathname)
			expect(view.result.current.location.search).toBe('?foreign=keep&q=older')
			expect(port.get().get('q')).toBe('older')
			expect(onNavigate).toHaveBeenCalledTimes(1)
			await act(async () => {
				await port.set(new Map([['page', '2']]))
			})
			expect(view.result.current.location.search).toBe('?foreign=keep&q=older&page=2')
			expect(view.result.current.location.hash).toBe('#details')
			unsubscribe()
		},
	)

	it('React Router notifies POP even when the restored history entry has the same query', async () => {
		function Wrapper({ children }: { children: ReactNode }) {
			return (
				<MemoryRouter
					initialEntries={['/?q=same', '/?q=same']}
					initialIndex={1}
				>
					{children}
				</MemoryRouter>
			)
		}
		const view = renderHook(() => ({ adapter: useRouterQueryPort(), navigate: useNavigate() }), {
			wrapper: Wrapper,
		})
		const onNavigate = vi.fn()
		const unsubscribe = view.result.current.adapter.port.subscribe(onNavigate)
		await act(async () => {
			await view.result.current.navigate(-1)
		})
		expect(onNavigate).toHaveBeenCalledTimes(1)
		expect(view.result.current.adapter.port.get().get('q')).toBe('same')
		unsubscribe()
	})
})
