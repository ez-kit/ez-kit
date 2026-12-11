import { renderHook } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { useOverlayOpenChange, useOverlayRef } from './adapter'

describe('overlay adapter prop composition', () => {
	it('tracks the surface and preserves an object ref through attach and detach', () => {
		const track = vi.fn()
		const ref = createRef<HTMLDivElement>()
		const surface = document.createElement('div')
		const view = renderHook(() => useOverlayRef(track, ref))
		const attach = view.result.current
		view.rerender()
		expect(view.result.current).toBe(attach)
		attach(surface)
		expect(ref.current).toBe(surface)
		attach(null)
		expect(ref.current).toBeNull()
		expect(track.mock.calls).toEqual([[surface], [null]])
	})

	it('preserves both callback-ref detachment and React 19 cleanup', () => {
		const surface = document.createElement('div')
		const track = vi.fn()
		const callback = vi.fn()
		const ordinaryRef = renderHook(() => useOverlayRef(track, callback)).result.current
		expect(ordinaryRef(surface)).toBeUndefined()
		ordinaryRef(null)
		expect(callback.mock.calls).toEqual([[surface], [null]])
		expect(track.mock.calls).toEqual([[surface], [null]])

		track.mockClear()
		const cleanup = vi.fn()
		const callbackWithCleanup = vi.fn(() => cleanup)
		const refWithCleanup = renderHook(() => useOverlayRef(track, callbackWithCleanup)).result.current
		refWithCleanup(surface)?.()
		expect(callbackWithCleanup.mock.calls).toEqual([[surface]])
		expect(cleanup).toHaveBeenCalledOnce()
		expect(track.mock.calls).toEqual([[surface], [null]])
	})

	it('processes the native request before notifying the application', () => {
		const calls: [string, boolean][] = []
		const view = renderHook(() =>
			useOverlayOpenChange(
				(open) => {
					calls.push(['lifecycle', open])
				},
				(open) => {
					calls.push(['app', open])
				},
			),
		)
		view.result.current(false)
		expect(calls).toEqual([
			['lifecycle', false],
			['app', false],
		])
	})
})
