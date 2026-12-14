import { describe, expect, it } from 'vitest'

import { rowOrderModel } from './row-order-model'

const rows = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }))
const measured = rows.map((_, index) => ({ index, start: index * 100, size: 100 }))

describe('virtual row display order', () => {
	it('projects mounted rows and disjoint held sources once, in dense index order', () => {
		const projected = rowOrderModel.projectDragOrder(rows, (row) => row.id, {
			sourceId: 'b',
			targetId: 'c',
			placement: 'after',
		})
		const indexes = rowOrderModel.getRowIndexMap(projected)
		expect(rowOrderModel.getRowIndexMap(projected)).toBe(indexes)
		const entries = rowOrderModel.getVirtualRowEntries(
			projected,
			measured.slice(2, 4),
			measured,
			['a', 'e', 'e'],
			indexes,
		)
		expect(
			entries.map(({ row, index, start, isHeldOutOfWindow }) => [row.id, index, start, isHeldOutOfWindow]),
		).toEqual([
			['a', 0, 0, true],
			['b', 2, 200, false],
			['d', 3, 300, false],
			['e', 4, 400, true],
		])
	})

	it('sorts a held source even when a stale mounted slot was omitted', () => {
		const shortened = rows.slice(0, 4)
		const entries = rowOrderModel.getVirtualRowEntries(shortened, measured.slice(3), measured, ['a'], null)
		expect(entries.map(({ row, isHeldOutOfWindow }) => [row.id, isHeldOutOfWindow])).toEqual([
			['a', true],
			['d', false],
		])
	})
})
