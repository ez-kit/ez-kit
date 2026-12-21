import { fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderGrid } from '../test-utils'

import { alignedScrollOffset } from './grid-scroll-port'

function box(left: number, top: number, width: number, height: number): DOMRect {
	return new DOMRect(left, top, width, height)
}

describe('scroll alignment', () => {
	const axis = { offset: 100, maximum: 500, size: 200, insets: { start: 20, end: 30 } }

	it('uses the unoccluded viewport for each explicit alignment', () => {
		const target = { start: 300, end: 350 }
		expect(alignedScrollOffset(axis, target, 'start')).toBe(280)
		expect(alignedScrollOffset(axis, target, 'center')).toBe(230)
		expect(alignedScrollOffset(axis, target, 'end')).toBe(180)
	})

	it('leaves visible items in place, reveals the nearest edge and clamps at bounds', () => {
		expect(alignedScrollOffset(axis, { start: 140, end: 200 }, 'auto')).toBe(100)
		expect(alignedScrollOffset(axis, { start: 110, end: 425 }, 'auto')).toBe(100)
		expect(alignedScrollOffset(axis, { start: 20, end: 150 }, 'auto')).toBe(0)
		expect(alignedScrollOffset(axis, { start: 800, end: 850 }, 'auto')).toBe(500)
	})
})

describe('React table scroll commands', () => {
	it('scrolls both axes in the ordinary table, preserves focus and detaches on unmount', () => {
		const { container, table, unmount } = renderGrid({
			getRowId: ({ id }) => String(id),
		})
		const scroll = table.scroll
		const port = container.querySelector<HTMLElement>('[data-scrollport~="x"]')
		const row = container.querySelector<HTMLElement>('[data-row-id="3"]')
		const header = container.querySelector<HTMLElement>('[data-slot="th"][data-column-id="age"]')
		expect(port).not.toBeNull()
		expect(row).not.toBeNull()
		expect(header).not.toBeNull()
		if (!port || !row || !header) throw new Error('Expected the scrollport, row and header to mount')

		const scrollTo = vi.fn()
		Object.defineProperties(port, {
			clientWidth: { value: 160 },
			clientHeight: { value: 120 },
			scrollWidth: { value: 600 },
			scrollHeight: { value: 600 },
			scrollTo: { value: scrollTo },
		})
		vi.spyOn(port, 'getBoundingClientRect').mockReturnValue(box(0, 0, 160, 120))
		vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(box(0, 220, 600, 40))
		vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(box(300, 0, 100, 40))
		row.tabIndex = 0
		row.focus()

		scroll.toCell('3', 'age', { align: { row: 'center', column: 'end' } })
		expect(scrollTo).toHaveBeenLastCalledWith({ left: 240, top: 180, behavior: 'instant' })
		expect(scrollTo).toHaveBeenCalledTimes(1)
		expect(document.activeElement).toBe(row)

		scroll.toCell('3', 'missing')
		scroll.toCell('missing', 'age')
		expect(scrollTo).toHaveBeenCalledTimes(1)
		expect(table.scroll).toBe(scroll)

		scroll.toColumn('age', { behavior: 'smooth' })
		expect(scrollTo).toHaveBeenLastCalledWith({ left: 240, top: 0, behavior: 'smooth' })
		fireEvent.wheel(port)
		expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, top: 0, behavior: 'instant' })

		unmount()
		scroll.toRow('3')
		expect(scrollTo).toHaveBeenCalledTimes(3)
	})
})
