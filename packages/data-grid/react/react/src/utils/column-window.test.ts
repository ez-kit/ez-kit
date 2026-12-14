import { describe, expect, it } from 'vitest'

import { logicalScrollLeft, setLogicalScrollLeft } from './column-window'

function scrollElement(scrollLeft: number) {
	return {
		scrollLeft,
		clientWidth: 540,
		scrollWidth: 2140,
		scrollTo(options: ScrollToOptions) {
			if (options.left !== undefined) this.scrollLeft = options.left
		},
	}
}

describe('logical scroll on the grid scrollport', () => {
	it('normalizes native RTL and clamps overscroll in both directions', () => {
		const rtl = scrollElement(-400.25)
		const ltr = scrollElement(400.25)
		expect(logicalScrollLeft(rtl, 'rtl')).toBe(400.25)
		expect(logicalScrollLeft(ltr, 'ltr')).toBe(400.25)
		rtl.scrollLeft = 5
		expect(logicalScrollLeft(rtl, 'rtl')).toBe(0)
		setLogicalScrollLeft(rtl, 'rtl', 1605)
		expect(rtl.scrollLeft).toBe(-1600)
		setLogicalScrollLeft(ltr, 'ltr', -5)
		expect(ltr.scrollLeft).toBe(0)
	})
})
