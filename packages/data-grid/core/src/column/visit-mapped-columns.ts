import type { MappedColumnDef } from './types'

/** Visit each mapped definition in declaration order, including descendants of header groups. */
export function visitMappedColumns<TRow extends object>(
	columns: readonly MappedColumnDef<TRow>[],
	visit: (column: MappedColumnDef<TRow>) => void,
): void {
	for (const column of columns) {
		visit(column)
		if ('columns' in column) visitMappedColumns(column.columns, visit)
	}
}

export function mappedColumnId<TRow extends object>(column: MappedColumnDef<TRow>): string | undefined {
	return column.id ?? (column as { accessorKey?: string }).accessorKey
}
