import { Fragment, forwardRef } from 'react'

import { useGridComponents } from '../components-context'

import { DataGridCell } from './cell'
import { useColumnWindow } from './column-window-context'
import { useDataGridRow, useOptionalRowScope } from './row-context'
import { RowScope } from './row-scope'
import { useDataGridState, useRenderCallbackState } from './table-context'

import type { RowRootProps, DataGridRowContext } from './row-context'
import type { ErasedRow, GridFeatures } from '../types'
import type { Cell, Row } from '@tanstack/table-core'
import type { ReactElement, ReactNode, Ref } from 'react'

/** What the per-cell renderer of a row receives. The grid owns cell order and keys. */
export type DataGridRowRenderArgs<TRow extends object = ErasedRow> = {
	row: Row<GridFeatures, TRow>
	cell: Cell<GridFeatures, TRow>
	/** The configured row drag handle, or null if this row cannot be dragged. */
	dragHandle: ReactNode
	isDragging: boolean
}

export type DataGridRowCellsProps<TRow extends object = ErasedRow> = {
	/** Render a single cell. Omit for the built-in system, editing and data cell renderers. */
	children?: ((args: DataGridRowRenderArgs<TRow>) => ReactNode) | undefined
}

export type DataGridRowProps<TRow extends object = ErasedRow> = RowRootProps &
	DataGridRowCellsProps<TRow> & {
		row: Row<GridFeatures, TRow>
	}

/** Render the grid-owned cells inside a custom row root returned by a Body item renderer. */
export function DataGridRowCells<TRow extends object = ErasedRow>({ children }: DataGridRowCellsProps<TRow> = {}) {
	const scope = useOptionalRowScope<TRow>()
	if (!scope) throw new Error('DataGrid.RowCells must be rendered inside <DataGrid.Body> or <DataGrid.Row>.')
	return <RowCells scope={scope}>{children}</RowCells>
}

function RowCells<TRow extends object>({
	scope: { row, dragHandle, isDragging },
	children,
}: DataGridRowCellsProps<TRow> & { scope: DataGridRowContext<TRow> }) {
	useRenderCallbackState(children !== undefined)
	const window = useColumnWindow<TRow>()
	const cells = useDataGridState(() => (window ? row.getAllCellsByColumnId() : row.getVisibleCells()))
	const renderCell = (cell: Cell<GridFeatures, TRow>) => (
		<Fragment key={cell.id}>
			{children ? children({ row, cell, dragHandle, isDragging }) : <DataGridCell cell={cell} />}
		</Fragment>
	)
	if (Array.isArray(cells)) return cells.map(renderCell)

	return window?.tracks.map(({ id }) => {
		const cell = cells[id]
		return cell ? renderCell(cell) : null
	})
}

function RowRoot<TRow extends object>({ props, children }: DataGridRowCellsProps<TRow> & { props?: RowRootProps }) {
	const { Tr } = useGridComponents().core
	const { rowProps } = useDataGridRow<TRow>(props)
	return (
		<Tr {...rowProps}>
			<DataGridRowCells<TRow>>{children}</DataGridRowCells>
		</Tr>
	)
}

// forwardRef preserves the custom root ref on React 18 as well as React 19.
function DataGridRowImpl<TRow extends object = ErasedRow>(
	{ row, children, 'data-pinned': pinned, 'data-virtual': virtual, ...props }: Omit<DataGridRowProps<TRow>, 'ref'>,
	ref: Ref<HTMLTableRowElement>,
) {
	const inherited = useOptionalRowScope<TRow>()
	const rootProps = { ...props, ref }
	if (inherited?.row.id === row.id) {
		return <RowRoot props={rootProps}>{children}</RowRoot>
	}
	return (
		<RowScope
			row={row}
			rowRootProps={{ 'data-pinned': pinned, 'data-virtual': virtual }}
		>
			<RowRoot props={rootProps}>{children}</RowRoot>
		</RowScope>
	)
}

export const DataGridRow = forwardRef(DataGridRowImpl) as <TRow extends object = ErasedRow>(
	props: DataGridRowProps<TRow>,
) => ReactElement | null
