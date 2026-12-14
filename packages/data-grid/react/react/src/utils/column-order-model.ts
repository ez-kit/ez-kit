import { columnOrderModel } from '@ez-kit/data-grid-core'

import { tableOptionInputs } from '../table-option-inputs'

import type { DataTable, GridFeatures } from '../types'
import type { ColumnMoveScope } from '@ez-kit/data-grid-core'

export type { ColumnMoveCapabilities } from '@ez-kit/data-grid-core'

export function getColumnMoveCapabilities<TRow extends object>(
	table: DataTable<GridFeatures, TRow>,
	columnId: string,
	scope?: ColumnMoveScope,
) {
	return columnOrderModel.getColumnMoveCapabilities(table, columnId, scope, tableOptionInputs(table))
}

export function getColumnVisualIndex<TRow extends object>(table: DataTable<GridFeatures, TRow>, columnId: string) {
	return columnOrderModel.getColumnVisualIndex(table, columnId, tableOptionInputs(table))
}
