import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useDynamicRowMeasurements } from './dynamic-row-measurements'

import type { VirtualItem, Virtualizer } from '@tanstack/react-virtual'

describe('dynamic row measurements', () => {
	it.each([
		{ condition: 'while the target fits', oldScrollHeight: 300, newHeight: 52 },
		{ condition: 'after the scroll extent grows', oldScrollHeight: 100, newHeight: 130 },
	])('restores the same row and displacement $condition', async ({ oldScrollHeight, newHeight }) => {
		const predecessor = document.createElement('tr')
		const scrollport = document.createElement('div')
		document.body.append(scrollport)
		scrollport.append(predecessor)
		scrollport.scrollTop = 90
		const scrollHeight = vi.spyOn(scrollport, 'scrollHeight', 'get').mockReturnValue(oldScrollHeight)
		const height = vi.spyOn(predecessor, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 80))
		let leading: VirtualItem = { key: 'visible', index: 1, start: 80, size: 64, end: 144, lane: 0 }
		const resizeItem = vi.fn((_index: number, size: number) => {
			leading = { ...leading, start: size, end: size + leading.size }
		})
		const scrollToOffset = vi.fn()
		const instance = {
			options: { estimateSize: () => 64 },
			scrollElement: scrollport,
			resizeItem,
			measure: vi.fn(),
			getVirtualItemForOffset: () => leading,
			getVirtualItems: () => [leading],
			getTotalSize: () => leading.end,
			get measurementsCache() {
				return [undefined, leading]
			},
			scrollToOffset,
		} as unknown as Virtualizer<HTMLDivElement, Element>
		const indexes = new Map([
			['predecessor', 0],
			['visible', 1],
		])
		const { result, rerender, unmount } = renderHook(
			({ data }: { data: string }) =>
				useDynamicRowMeasurements({
					virtualizer: instance,
					indexes,
					editing: null,
					expanded: undefined,
					data,
					columns: undefined,
					layout: undefined,
				}),
			{ initialProps: { data: 'old' } },
		)

		try {
			act(() => {
				result.current?.ref('predecessor', 'row')(predecessor)
			})
			await waitFor(() => {
				expect(resizeItem).toHaveBeenCalledWith(0, 80)
			})
			height.mockReturnValue(new DOMRect(0, 0, 100, newHeight))
			rerender({ data: 'new' })
			const target = newHeight + 10
			if (target > oldScrollHeight) {
				expect(scrollToOffset).not.toHaveBeenCalled()
				scrollHeight.mockReturnValue(300)
			}
			await waitFor(() => {
				expect(scrollToOffset).toHaveBeenCalledExactlyOnceWith(target, { behavior: 'instant' })
			})
		} finally {
			unmount()
			scrollport.remove()
		}
	})

	it('clears the virtualizer measurements when returning to fixed heights', async () => {
		const resizeItem = vi.fn()
		const measure = vi.fn()
		const instance = {
			options: { estimateSize: () => 64 },
			scrollElement: null,
			resizeItem,
			measure,
			getVirtualItems: () => [],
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
