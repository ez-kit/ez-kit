import { defaultMessages } from '@ez-kit/data-grid-core'
import { describe, expect, it } from 'vitest'

import { ItemsSourceSlot } from '../items-source'

import { formatBatchValue } from './batch-preview'

describe('formatBatchValue', () => {
	it('uses static item labels for equivalent primitive values', () => {
		const column = {
			columnDef: {
				meta: { cell: { type: 'select', config: {} }, creating: { items: [{ value: 'ready', label: 'Ready' }] } },
			},
		}
		expect(formatBatchValue('ready', column, ItemsSourceSlot.Creating, defaultMessages)).toBe('Ready')
	})

	it('uses the editing list and the column number and boolean configuration', () => {
		const select = {
			columnDef: { meta: { cell: { type: 'select', config: {} }, editing: { items: [{ value: 'x', label: 'Ex' }] } } },
		}
		const number = { columnDef: { meta: { cell: { type: 'number', config: { decimals: 2, locale: 'en-US' } } } } }
		const boolean = { columnDef: { meta: { cell: { type: 'boolean', config: { trueLabel: 'Enabled' } } } } }
		expect(formatBatchValue('x', select, ItemsSourceSlot.Editing, defaultMessages)).toBe('Ex')
		expect(formatBatchValue(1234.5, number, ItemsSourceSlot.Editing, defaultMessages)).toBe('1,234.50')
		expect(formatBatchValue(true, boolean, ItemsSourceSlot.Creating, defaultMessages)).toBe('Enabled')
		expect(formatBatchValue(false, boolean, ItemsSourceSlot.Creating, defaultMessages)).toBe(defaultMessages.cells.no)
	})

	it('formats valid dates predictably and safely skips unsupported objects', () => {
		const column = {
			columnDef: { meta: { cell: { type: 'date', config: { format: { year: 'numeric', month: 'short' } } } } },
		}
		const date = new Date('2024-02-03T23:00:00.000Z')
		expect(formatBatchValue(date, column, ItemsSourceSlot.Creating, defaultMessages)).toBe(
			date.toLocaleDateString(undefined, { year: 'numeric', month: 'short' }),
		)
		expect(formatBatchValue('2024-02-03', column, ItemsSourceSlot.Creating, defaultMessages)).toBe(
			new Date('2024-02-03').toLocaleDateString(undefined, { year: 'numeric', month: 'short' }),
		)
		expect(formatBatchValue(new Date(Number.NaN), column, ItemsSourceSlot.Creating, defaultMessages)).toBe('—')
		expect(formatBatchValue({ toString: () => 'unsafe' }, column, ItemsSourceSlot.Creating, defaultMessages)).toBe('—')
	})
})
