import { columnOrderModel } from '@ez-kit/data-grid-core'

import type { DataTable, GridFeatures } from '../types'
import type { Column } from '@tanstack/table-core'

export function getVisualLeafColumns<TRow extends object>(
	table: DataTable<GridFeatures, TRow>,
): Column<GridFeatures, TRow>[] {
	return columnOrderModel.getVisualLeafColumns(table)
}
