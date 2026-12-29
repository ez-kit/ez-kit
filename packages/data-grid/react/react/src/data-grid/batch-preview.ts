import { formatNumber } from '../cell-types/number'
import { configLayersOf, labelListOf } from '../items-source/lists'

import type { ItemsSourceSlot } from '../items-source'
import type { ItemsMeta } from '../items-source/lists'
import type { GridMessages } from '@ez-kit/data-grid-core'

type BatchValueColumn = { columnDef: { meta?: unknown } }
type BatchValueSlot = typeof ItemsSourceSlot.Creating | typeof ItemsSourceSlot.Editing

function record(value: unknown): Record<string, unknown> | undefined {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined
}

function metadata(column: BatchValueColumn): ItemsMeta {
	return record(column.columnDef.meta) ?? {}
}

function configFor(meta: ItemsMeta, slot: BatchValueSlot): Record<string, unknown> {
	const config = { ...(record(meta.cell?.config) ?? {}) }
	for (const layer of configLayersOf(meta, slot)) Object.assign(config, record(layer) ?? {})
	return config
}

function staticLabel(value: unknown, meta: ItemsMeta, slot: BatchValueSlot): string | undefined {
	const items = labelListOf(meta, slot)?.items
	if (items === undefined || (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean'))
		return undefined
	const match = items.find((item) => item.value === String(value))
	return typeof match?.label === 'string' ? match.label : undefined
}

/** Safe value-only formatting shared by temporary-row previews and Batch Review. */
export function formatBatchValue(
	value: unknown,
	column: BatchValueColumn,
	slot: BatchValueSlot,
	messages: GridMessages,
): string {
	if (value === null || value === undefined) return '—'
	const meta = metadata(column)
	const label = staticLabel(value, meta, slot)
	if (label !== undefined) return label
	const config = configFor(meta, slot)

	if (typeof value === 'boolean') {
		if (typeof config.trueLabel === 'string' && value) return config.trueLabel
		if (typeof config.falseLabel === 'string' && !value) return config.falseLabel
		return value ? messages.cells.yes : messages.cells.no
	}
	if (typeof value === 'number' && meta.cell?.type === 'number') {
		try {
			return formatNumber(value, config)
		} catch {
			return String(value)
		}
	}
	if (value instanceof Date || (typeof value === 'string' && meta.cell?.type === 'date')) {
		const date = value instanceof Date ? value : new Date(value)
		if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : '—'
		try {
			return date.toLocaleDateString(undefined, config.format as Intl.DateTimeFormatOptions | undefined)
		} catch {
			return date.toLocaleDateString()
		}
	}
	if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') return String(value)
	return '—'
}
