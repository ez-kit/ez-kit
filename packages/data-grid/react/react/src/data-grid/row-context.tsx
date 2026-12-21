import { createContext, useContext, useMemo } from 'react'

import { joinClassNames } from '../utils/class-names'
import { mergeRefs } from '../utils/merge-refs'

import { TableContext } from './table-context'

import type { PinSide } from './use-pinned-row-offsets'
import type { DataTable, ErasedRow, GridFeatures, TrProps } from '../types'
import type { Row } from '@tanstack/table-core'
import type { ReactNode, SyntheticEvent } from 'react'

/** Props accepted by a custom or built-in row root. */
export type RowRootProps = Omit<TrProps, 'children'> & {
	'data-pinned'?: PinSide | undefined
	'data-virtual'?: 'row' | 'row-held' | undefined
}

export type DataGridRowContext<TRow extends object> = {
	table: DataTable<GridFeatures, TRow>
	row: Row<GridFeatures, TRow>
	rootProps: RowRootProps
	optionProps: Omit<TrProps, 'children' | 'ref'> | undefined
	dragHandle: ReactNode
	isDragging: boolean
}

export type DataGridRowScope<TRow extends object = ErasedRow> = {
	row: Row<GridFeatures, TRow>
	rowProps: RowRootProps
	dragHandle: ReactNode
	isDragging: boolean
}

const RowContext = createContext<DataGridRowContext<ErasedRow> | null>(null)

export function RowProvider<TRow extends object>({
	value,
	children,
}: {
	value: DataGridRowContext<TRow>
	children: ReactNode
}) {
	return <RowContext.Provider value={value as unknown as DataGridRowContext<ErasedRow>}>{children}</RowContext.Provider>
}

export function useOptionalRowScope<TRow extends object>(): DataGridRowContext<TRow> | null {
	const scope = useContext(RowContext)
	const table = useContext(TableContext)
	// A grid nested in a cell owns its rows even when their IDs match the outer grid.
	return (scope?.table === table ? scope : null) as unknown as DataGridRowContext<TRow> | null
}

function composeHandlers<TEvent extends SyntheticEvent>(
	own: ((event: TEvent) => void) | undefined,
	configured: ((event: TEvent) => void) | undefined,
	grid?: (event: TEvent) => void,
): ((event: TEvent) => void) | undefined {
	if (!own && !configured) return grid
	return (event) => {
		own?.(event)
		if (!event.defaultPrevented) configured?.(event)
		if (!event.defaultPrevented) grid?.(event)
	}
}

/**
 * The row and root props in a Body item renderer or a standalone Row. Spread rowProps onto
 * one compatible row host and render DataGrid.RowCells inside it for the grid's column window.
 * Pass custom props here to compose the root ref and allow handlers to cancel grid actions.
 */
export function useDataGridRow<TRow extends object = ErasedRow>(props?: RowRootProps): DataGridRowScope<TRow> {
	const scope = useOptionalRowScope<TRow>()
	const rootRef = scope?.rootProps.ref
	const customRef = props?.ref
	const ref = useMemo(() => (customRef ? mergeRefs(rootRef, customRef) : rootRef), [rootRef, customRef])
	if (!scope) throw new Error('useDataGridRow() must be called inside a <DataGrid.Body> item or <DataGrid.Row>.')

	const { row, optionProps, rootProps, dragHandle, isDragging } = scope
	const style =
		optionProps?.style || props?.style || rootProps.style
			? { ...optionProps?.style, ...props?.style, ...rootProps.style }
			: undefined

	return {
		row,
		dragHandle,
		isDragging,
		rowProps: {
			...optionProps,
			...props,
			...rootProps,
			ref,
			style,
			className: joinClassNames(optionProps?.className, props?.className),
			onClick: composeHandlers(props?.onClick, optionProps?.onClick),
			onKeyDown: composeHandlers(props?.onKeyDown, optionProps?.onKeyDown, rootProps.onKeyDown),
		},
	}
}
