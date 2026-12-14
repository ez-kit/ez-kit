import { featureConfig, isFeatureEnabled } from './feature-flag'
import { mergeOptionDefaults } from './merge-option-defaults'

import type { ColumnVirtualizationConfig, RowVirtualizationConfig, VirtualizationConfig } from '../types'

type OptionsRecord = Record<string, unknown>

function virtualizationLayer(options: OptionsRecord): OptionsRecord {
	const virtualization = options.virtualization
	if (virtualization === true) {
		// The scalar shorthand always means rows only, even above column-enabled defaults.
		return { ...options, virtualization: { enabled: true, row: { enabled: true }, column: false } }
	}
	if (
		typeof virtualization !== 'object' ||
		virtualization === null ||
		!('row' in virtualization || 'column' in virtualization)
	)
		return options
	const axes = virtualization as { row?: unknown; column?: unknown }
	return {
		...options,
		virtualization: {
			...axes,
			...(axes.row === true ? { row: { enabled: true } } : {}),
			...(axes.column === true ? { column: { enabled: true } } : {}),
		},
	}
}

/** Merge authored grid defaults, giving the scalar row shorthand precedence over both axes. */
export function mergeGridDefaults(base: OptionsRecord, over: OptionsRecord): OptionsRecord {
	return base.virtualization !== undefined && over.virtualization !== undefined
		? mergeOptionDefaults(virtualizationLayer(base), virtualizationLayer(over))
		: mergeOptionDefaults(base, over)
}

/** Normalized virtualized config stored on the table instance. */
export type NormalizedVirtualizationConfig = {
	row?: Omit<RowVirtualizationConfig, 'enabled'>
	column?: Omit<ColumnVirtualizationConfig, 'enabled'>
}

export function normalizeVirtualization(
	virtualization: boolean | VirtualizationConfig | undefined,
): NormalizedVirtualizationConfig | undefined {
	if (!isFeatureEnabled(virtualization)) return undefined
	if (typeof virtualization !== 'object') return { row: {} }
	const row = resolveAxis(virtualization.row)
	const column = resolveAxis(virtualization.column)
	if (!row && !column) return undefined
	return { ...(row ? { row } : {}), ...(column ? { column } : {}) }
}

function resolveAxis<T extends { enabled?: boolean }>(axis: boolean | T | undefined): Omit<T, 'enabled'> | undefined {
	if (axis === true) return {} as Omit<T, 'enabled'>
	const config = featureConfig(axis)
	if (!config) return undefined
	const { enabled: _enabled, ...options } = config
	return options
}
