import { act, render, screen } from '@testing-library/react'
import { startTransition, Suspense, useLayoutEffect } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { describe, expect, it } from 'vitest'

import { SourceMutationCancelledError } from '../source-errors'

import { useRouterQueryPort } from './use-router-query-port'

import type { QueryPort } from './adapter'

const pending = new Promise<never>(() => undefined)
describe('committed URL ownership', () => {
	it('React Router reads the committed route and protects external navigation during Suspense', async () => {
		let port: QueryPort | undefined
		let navigate: ReturnType<typeof useNavigate> | undefined
		let attempted = false
		let committed = ''
		function View() {
			port = useRouterQueryPort().port
			const location = useLocation()
			navigate = useNavigate()
			useLayoutEffect(() => {
				committed = location.pathname + location.search
			}, [location])
			if (location.pathname === '/new') {
				attempted = true
				// eslint-disable-next-line @typescript-eslint/only-throw-error -- React Suspense probe.
				throw pending
			}
			return <span>old router screen</span>
		}
		const view = render(
			<MemoryRouter initialEntries={['/old?q=old']}>
				<Suspense fallback='loading'>
					<View />
				</Suspense>
			</MemoryRouter>,
		)
		await act(async () => {
			startTransition(() => {
				void navigate?.('/new?q=new')
			})
			await Promise.resolve()
		})
		expect(screen.getByText('old router screen')).toBeInTheDocument()
		expect(committed).toBe('/old?q=old')
		expect(attempted).toBe(true)
		expect(port?.get().get('q')).toBe('old')
		await act(async () => {
			await expect(port?.set(new Map([['page', '2']]))).rejects.toBeInstanceOf(SourceMutationCancelledError)
		})
		expect(committed).toBe('/old?q=old')
		view.unmount()
	})
})
