import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { Component, StrictMode, createContext, memo, useContext, useEffect, useRef, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { OverlayProvider, defineOverlay, useOverlay, useOverlayControls } from './index'

import type { OverlayApi, OverlayControls, OverlaySession } from './index'
import type { ReactNode } from 'react'

function required<T>(value: T | undefined): T {
	if (value === undefined) throw new Error('Expected the overlay to be mounted')
	return value
}

function command<T>(execute: () => T): T {
	let value!: T
	act(() => {
		value = execute()
	})
	return value
}

describe('overlay lifecycle', () => {
	it('isolates scoped commands and keeps instances independent after the opener unmounts', async () => {
		const outer = renderHook(useOverlay, { wrapper: OverlayProvider }).result.current
		let inner: OverlayApi | undefined
		function Opener() {
			const api = useOverlay()
			useEffect(() => {
				inner = api
			}, [api])
			return null
		}
		const view = render(
			<OverlayProvider>
				<Opener />
			</OverlayProvider>,
		)
		const definition = defineOverlay<{ title: string }, boolean>(({ title }) => <div>{title}</div>)
		const [first, second] = command(() => [
			required<OverlayApi>(inner).open(definition, { title: 'First window' }),
			required<OverlayApi>(inner).open(definition, { title: 'Second window' }),
		])
		expect(first.id).not.toBe(second.id)
		act(() => {
			outer.closeAll()
		})
		view.rerender(<OverlayProvider />)
		expect(screen.getByText('First window')).toBeInTheDocument()
		act(() => {
			first.close('cancel')
		})
		expect(await first.result).toEqual({ status: 'dismissed', reason: 'cancel' })
		await first.closed
		expect(screen.getByText('Second window')).toBeInTheDocument()
		act(() => {
			required<OverlayApi>(inner).closeAll('outside')
		})
		expect(await second.result).toEqual({ status: 'dismissed', reason: 'outside' })
		await second.closed
	})

	it('shallow merges in command order while preserving React state and unrelated renders', () => {
		const commandRender = vi.fn()
		const otherRender = vi.fn(() => <div>Unrelated window</div>)
		const calls: OverlayApi[] = []
		function Commands() {
			const api = useOverlay()
			useEffect(() => {
				calls.push(api)
			}, [api])
			commandRender()
			return null
		}
		function Form({ label, nested }: { label: string; nested: { value: number; old?: boolean } }) {
			const [count, setCount] = useState(0)
			return (
				<button
					onClick={() => {
						setCount(count + 1)
					}}
				>
					{label} {nested.value} {String(nested.old)} {count}
				</button>
			)
		}
		render(
			<OverlayProvider>
				<Commands />
			</OverlayProvider>,
		)
		const api = required(calls[0])
		const nested: { value: number; old?: boolean } = { value: 1, old: true }
		const first = command(() => api.open(Form, { label: 'a', nested }))
		command(() => api.open(otherRender))
		fireEvent.click(screen.getByRole('button', { name: 'a 1 true 0' }))
		act(() => {
			first.update({ nested: { value: 2 } })
			first.update((data) => ({ label: data.label + 'b' }))
			first.update((data) => ({ label: data.label + 'c' }))
		})
		expect(screen.getByRole('button', { name: 'abc 2 undefined 1' })).toBeInTheDocument()
		expect(commandRender).toHaveBeenCalledTimes(1)
		expect(otherRender).toHaveBeenCalledTimes(1)
		expect(calls).toEqual([api])
	})

	it('settles the result before committed removal and ignores early and stale callbacks', async () => {
		const { result } = renderHook(useOverlay, { wrapper: OverlayProvider })
		let controls: OverlayControls<boolean> | undefined
		const session = command(() =>
			result.current.open<boolean>({
				render: (current) => {
					controls = current
					return <div>Window {current.isOpen ? 'open' : 'closing'}</div>
				},
				exitTimeoutMs: 2000,
			}),
		)
		const exited = vi.fn()
		void session.closed.then(exited)
		act(() => {
			required<OverlayControls<boolean>>(controls).onExited()
		})
		expect(screen.getByText('Window open')).toBeInTheDocument()
		act(() => {
			required<OverlayControls<boolean>>(controls).resolve(true)
			required<OverlayControls<boolean>>(controls).close('escape')
			session.close('outside')
			required<OverlayControls<boolean>>(controls).resolve(false)
		})
		expect(await session.result).toEqual({ status: 'resolved', value: true })
		expect(exited).not.toHaveBeenCalled()
		expect(screen.getByText('Window closing')).toBeInTheDocument()
		await act(() => {
			required<OverlayControls<boolean>>(controls).onExited()
			required<OverlayControls<boolean>>(controls).onExited()
			return Promise.resolve()
		})
		expect(exited).toHaveBeenCalledTimes(1)
		expect(screen.queryByText('Window closing')).not.toBeInTheDocument()
		command(() => result.current.open(() => <div>New window</div>))
		act(() => {
			required<OverlayControls<boolean>>(controls).onExited()
		})
		expect(screen.getByText('New window')).toBeInTheDocument()
	})

	it('skips exit before mount and skips updates when closing begins within the updater', async () => {
		const { result } = renderHook(useOverlay, { wrapper: OverlayProvider })
		const renderEarly = vi.fn(() => <div>Should never mount</div>)
		const early = command(() => {
			const handle = result.current.open({ render: renderEarly, exitTimeoutMs: 60_000 })
			handle.close()
			return handle
		})
		expect(await early.result).toEqual({ status: 'dismissed', reason: 'programmatic' })
		await early.closed
		expect(renderEarly).not.toHaveBeenCalled()

		const session = command(() =>
			result.current.open(
				({ label }: { label: string }) => <div>{label}</div>,
				{ label: 'Existing label' },
				{ exitTimeoutMs: 2000 },
			),
		)
		const update = vi.fn(() => ({ label: 'Unexpected label' }))
		act(() => {
			session.update(() => {
				session.close()
				return { label: 'Unexpected label' }
			})
			session.update(update)
		})
		expect(update).not.toHaveBeenCalled()
		expect(screen.getByText('Existing label')).toBeInTheDocument()
		expect(await session.result).toEqual({ status: 'dismissed', reason: 'programmatic' })
	})

	it('starts the watchdog at logical close, supports zero and rejects invalid timeouts', async () => {
		const { result } = renderHook(useOverlay, { wrapper: OverlayProvider })
		const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
		vi.useFakeTimers()
		try {
			const api = result.current
			for (const exitTimeoutMs of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
				expect(() => api.open({ render: () => null, exitTimeoutMs })).toThrow(RangeError)
			}
			const session = command(() => api.open({ render: () => <div>Watched window</div>, exitTimeoutMs: 100 }))
			act(() => {
				vi.advanceTimersByTime(1000)
			})
			expect(warning).not.toHaveBeenCalled()
			act(() => {
				session.close('escape')
			})
			act(() => {
				vi.advanceTimersByTime(99)
			})
			expect(screen.getByText('Watched window')).toBeInTheDocument()
			act(() => {
				vi.advanceTimersByTime(1)
			})
			await session.closed
			expect(warning).toHaveBeenCalledTimes(1)
			expect(await session.result).toEqual({ status: 'dismissed', reason: 'escape' })
			const immediate = command(() => api.open({ render: () => <div>Immediate window</div>, exitTimeoutMs: 0 }))
			act(() => {
				immediate.close()
			})
			await immediate.closed
			expect(screen.queryByText('Immediate window')).not.toBeInTheDocument()
		} finally {
			vi.useRealTimers()
			warning.mockRestore()
		}
	})

	it('keeps effect opens through Strict Mode replay and settles all promises on permanent disposal', async () => {
		const sessions: OverlaySession<void>[] = []
		let api: OverlayApi | undefined
		function OpenOnCommit() {
			const overlay = useOverlay()
			const opened = useRef(false)
			useEffect(() => {
				api = overlay
				if (opened.current) return
				opened.current = true
				sessions.push(overlay.open(() => <div>Opened in an effect</div>))
				sessions.push(
					overlay.open({
						render: ({ resolve }) => (
							<button
								onClick={() => {
									resolve()
								}}
							>
								Resolve
							</button>
						),
						exitTimeoutMs: 60_000,
					}),
				)
			}, [overlay])
			return null
		}
		const view = render(
			<StrictMode>
				<OverlayProvider>
					<OpenOnCommit />
				</OverlayProvider>
			</StrictMode>,
		)
		await act(() => Promise.resolve())
		expect(screen.getByText('Opened in an effect')).toBeInTheDocument()
		fireEvent.click(screen.getByRole('button', { name: 'Resolve' }))
		view.unmount()
		const [pending, resolved] = sessions
		required(pending).close('cancel')
		expect(() => required<OverlayApi>(api).open(() => null)).toThrow('OverlayProvider has unmounted')
		expect(await required(pending).result).toEqual({ status: 'dismissed', reason: 'provider-unmounted' })
		expect(await required(resolved).result).toEqual({ status: 'resolved', value: undefined })
		await Promise.all(sessions.map(({ closed }) => closed))
	})

	it.each(['render failure', 'mismatched definition'] as const)('settles and forwards %s to React', async (failure) => {
		const seen = vi.fn()
		const error = new Error('Failed overlay')
		const other = defineOverlay<object, true>(() => null)
		function MismatchedView() {
			useOverlayControls(other)
			return null
		}
		const mismatch = defineOverlay<object, true>(() => <MismatchedView />)
		class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
			state = { failed: false }
			static getDerivedStateFromError() {
				return { failed: true }
			}
			componentDidCatch(caught: unknown) {
				seen(caught)
			}
			render() {
				return this.state.failed ? <div>Boundary fallback</div> : this.props.children
			}
		}
		function Wrapper({ children }: { children: ReactNode }) {
			return (
				<Boundary>
					<OverlayProvider>{children}</OverlayProvider>
				</Boundary>
			)
		}
		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		try {
			const { result } = renderHook(useOverlay, { wrapper: Wrapper })
			const session = command(() =>
				failure === 'mismatched definition'
					? result.current.open(mismatch, {})
					: result.current.open(() => {
							throw error
						}),
			)
			expect(await session.result).toEqual({ status: 'dismissed', reason: 'render-error' })
			await session.closed
			if (failure === 'mismatched definition') {
				expect(seen).toHaveBeenCalledWith(
					new Error('[@ez-kit/overlay-react] Overlay controls require an instance of the supplied definition.'),
				)
			} else {
				expect(seen).toHaveBeenCalledWith(error)
			}
			expect(screen.getByText('Boundary fallback')).toBeInTheDocument()
		} finally {
			log.mockRestore()
		}
	})

	it('resolves and closes the current instance from the definition hook', async () => {
		const edit = defineOverlay<{ name: string }, true>((props) => <Editor {...props} />)
		function Editor({ name }: { name: string }) {
			const { close, resolve } = useOverlayControls(edit)
			return (
				<>
					<button
						onClick={() => {
							resolve(true)
						}}
					>
						Confirm {name}
					</button>
					<button
						onClick={() => {
							close('cancel')
						}}
					>
						Cancel {name}
					</button>
				</>
			)
		}

		const { result } = renderHook(useOverlay, { wrapper: OverlayProvider })
		const first = command(() => result.current.open(edit, { name: 'first' }))
		const second = command(() => result.current.open(edit, { name: 'second' }))
		fireEvent.click(screen.getByRole('button', { name: 'Confirm second' }))
		expect(await second.result).toEqual({ status: 'resolved', value: true })
		await second.closed
		expect(screen.getByRole('button', { name: 'Confirm first' })).toBeVisible()
		fireEvent.click(screen.getByRole('button', { name: 'Cancel first' }))
		expect(await first.result).toEqual({ status: 'dismissed', reason: 'cancel' })
		await first.closed
	})

	it('rejects inline data objects before creating a session', () => {
		const { result } = renderHook(useOverlay, { wrapper: OverlayProvider })
		const renderDetails = vi.fn(() => <div>Details</div>)
		const input = { data: { message: 'Loading…' }, render: renderDetails }
		// @ts-expect-error JavaScript consumers can still submit a removed call shape.
		expect(() => result.current.open(input)).toThrow('Use open(component, props)')
		expect(renderDetails).not.toHaveBeenCalled()
	})

	it('opens a React component with its props and resolves from context', async () => {
		function ConfirmDialogView({ name }: { name: string }) {
			const { close, resolve } = useOverlayControls()
			const [count, setCount] = useState(0)
			return (
				<>
					<button
						onClick={() => {
							setCount(count + 1)
						}}
					>
						{name}: {count}
					</button>
					<button
						onClick={() => {
							resolve(name)
						}}
					>
						Confirm {name}
					</button>
					<button
						onClick={() => {
							close('cancel')
						}}
					>
						Cancel {name}
					</button>
				</>
			)
		}

		const { result } = renderHook(useOverlay, { wrapper: OverlayProvider })
		const draft = command(() => result.current.open<{ name: string }, string>(ConfirmDialogView, { name: 'Draft' }))
		const MemoDialogView = memo(ConfirmDialogView)
		const other = command(() => result.current.open(MemoDialogView, { name: 'Other' }))
		fireEvent.click(screen.getByRole('button', { name: 'Draft: 0' }))
		act(() => {
			draft.update({ name: 'Edited' })
		})
		expect(screen.getByRole('button', { name: 'Edited: 1' })).toBeVisible()
		fireEvent.click(screen.getByRole('button', { name: 'Confirm Edited' }))
		expect(await draft.result).toEqual({ status: 'resolved', value: 'Edited' })
		await draft.closed
		fireEvent.click(screen.getByRole('button', { name: 'Cancel Other' }))
		expect(await other.result).toEqual({ status: 'dismissed', reason: 'cancel' })
		await other.closed
	})

	it('renders with the host ancestry and exposes the current instance controls', () => {
		const Scope = createContext('default')
		function View() {
			const scope = useContext(Scope)
			const controls = useOverlayControls()
			expect(controls.resolve).toBeTypeOf('function')
			return <div>{scope}</div>
		}
		function Open() {
			const overlay = useOverlay()
			return <button onClick={() => overlay.open(() => <View />)}>Open</button>
		}
		render(
			<Scope.Provider value='Host context'>
				<OverlayProvider>
					<Scope.Provider value='Caller context'>
						<Open />
					</Scope.Provider>
				</OverlayProvider>
			</Scope.Provider>,
		)
		fireEvent.click(screen.getByRole('button', { name: 'Open' }))
		expect(screen.getByText('Host context')).toBeInTheDocument()
	})

	it('hydrates the empty host and accepts opens from the first child effect', () => {
		function OpenOnHydration() {
			const overlay = useOverlay()
			useEffect(() => {
				overlay.open(() => <div>Hydrated window</div>)
			}, [overlay])
			return <div>Server content</div>
		}
		const view = (
			<OverlayProvider>
				<OpenOnHydration />
			</OverlayProvider>
		)
		const container = document.createElement('div')
		document.body.append(container)
		container.innerHTML = renderToString(view)
		expect(container).toHaveTextContent('Server content')
		expect(container).not.toHaveTextContent('Hydrated window')
		const onRecoverableError = vi.fn()
		render(view, { container, hydrate: true, onRecoverableError })
		expect(container).toHaveTextContent('Hydrated window')
		expect(onRecoverableError).not.toHaveBeenCalled()
	})
})
