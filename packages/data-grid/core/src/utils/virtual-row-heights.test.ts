import { describe, expect, it, vi } from 'vitest'

import { createVirtualRowHeights } from './virtual-row-heights'

describe('virtual row heights', () => {
	it('keeps the measured maximum while isolating editor and expanded-panel growth', () => {
		const heights = createVirtualRowHeights()
		const changed = vi.fn()
		const collapsed = () => false
		heights.record('r0', 'row', 40)
		expect(heights.floor('r0')).toBe(40)
		heights.record('r0', 'row', 96)
		expect(heights.record('r0', 'row', 40)).toBe(false)
		expect(heights.floor('r0')).toBe(96)

		heights.setLayout('r0', collapsed, changed)
		heights.record('r0', 'row', 120)
		expect(heights.floor('r0')).toBe(120)
		heights.setLayout(null, (id) => id === 'r0', changed)
		expect(changed).toHaveBeenCalledWith('r0')
		expect(heights.floor('r0')).toBe(96)

		heights.record('r0', 'panel', 25)
		expect(heights.panel('r0')).toBe(25)
		heights.setLayout(null, collapsed, changed)
		expect(heights.panel('r0')).toBe(0)
		expect(heights.clear()).toBe(true)
		expect(heights.floor('r0')).toBeUndefined()
	})
})
