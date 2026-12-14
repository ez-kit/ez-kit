import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useDynamicRowMeasurements } from './dynamic-row-measurements'

import type { Virtualizer } from '@tanstack/react-virtual'

describe('dynamic row measurements', () => {
	it('clears the virtualizer measurements when returning to fixed heights', async () => {
		const resizeItem = vi.fn()
		const measure = vi.fn()
		const instance = {
			options: { estimateSize: () => 64 },
			scrollElement: null,
			resizeItem,
			measure,
		} as unknown as Virtualizer<HTMLDivElement, Element>
		const indexes = new Map([['row', 0]])
		const table = document.createElement('table')
		const row = table.insertRow()
		document.body.append(table)
		vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 40))

		const { result, rerender, unmount } = renderHook(
			({ dynamic }: { dynamic: boolean }) =>
				useDynamicRowMeasurements({
					virtualizer: dynamic ? instance : null,
					indexes,
					editing: null,
					expanded: undefined,
					data: undefined,
					columns: undefined,
					layout: undefined,
				}),
			{ initialProps: { dynamic: true } },
		)

		const register = result.current?.ref('row', 'row')
		act(() => {
			register?.(row)
		})
		await waitFor(() => {
			expect(resizeItem).toHaveBeenCalledWith(0, 40)
		})

		act(() => {
			register?.(null)
		})
		rerender({ dynamic: false })
		expect(measure).toHaveBeenCalledTimes(1)
		unmount()
		table.remove()
	})
})
