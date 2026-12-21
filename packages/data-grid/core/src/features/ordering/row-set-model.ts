type RowSetTable = {
	getRowCount?: () => number
	getRowModel: () => { rows: readonly unknown[] }
	options: { manualPagination?: boolean | undefined; rowCount?: number | undefined }
	grid: {
		virtualization?: { row?: unknown } | undefined
		pagination: {
			infinite?: { hasNextPage: boolean; hasPreviousPage: boolean } | undefined
			enabled: boolean
		}
	}
}

/**
 * Whether this grid's DOM holds every row it has.
 *
 * `aria-rowcount` / `aria-rowindex` exist for the case where it does not — paginated, virtualized
 * or infinitely scrolled — and ARIA is explicit that they are unnecessary when every row is
 * present. So a plain grid gets neither, and a reader counts the rows it can see.
 *
 * Read by mode first, never by `manualPagination` alone: the core sets that flag for every grid
 * that does not page client-side — an unpaged one included — only to keep the rows from being
 * sliced, so it means "server pages" only once pagination is known to be on.
 */
function hasPartialRowSet(table: RowSetTable): boolean {
	if (table.grid.virtualization?.row !== undefined) return true
	const infinite = table.grid.pagination.infinite
	if (infinite !== undefined) return hasMoreToLoad(infinite)
	if (!table.grid.pagination.enabled) return false
	if (table.options.manualPagination === true) return true
	const total = rowTotalOf(table)
	return total !== undefined && total > table.getRowModel().rows.length
}

/**
 * Whether an infinite grid can still load rows at either end — the feed is bidirectional, so
 * an earlier page counts as much as a later one.
 */
function hasMoreToLoad(infinite: { hasNextPage: boolean; hasPreviousPage: boolean }): boolean {
	return infinite.hasNextPage || infinite.hasPreviousPage
}

/**
 * The grid's row total, or `undefined` when it has no way to have one.
 *
 * Optional-called, not called: `getRowCount` is `rowPaginationFeature`'s, and every caller here
 * runs for a grid that may not have registered it — a set without pagination used to fail as
 * `table.getRowCount is not a function` on first render. See `feature-optionality.test.tsx`.
 */
function rowTotalOf(table: RowSetTable): number | undefined {
	return table.getRowCount?.()
}

/**
 * Whether the grid's row total means anything. This is the same test `pagination.tsx` makes
 * before it prints "of N": client-side pagination counts the model it holds, and a manual grid
 * knows only what the consumer told it.
 *
 * An infinite grid is read by its mode, not by `manualPagination`: the core sets that flag in
 * infinite mode only to stop the rows being sliced to one page, so it says nothing about a
 * server here. What it accumulated is the total exactly when nothing is left to load. An unpaged
 * grid is read the same way, for the same reason: the flag is on there too, and the model it holds
 * is the whole set.
 */
function hasTrustedRowTotal(table: RowSetTable): boolean {
	const infinite = table.grid.pagination.infinite
	if (infinite !== undefined) return !hasMoreToLoad(infinite)
	if (!table.grid.pagination.enabled) return true
	return table.options.manualPagination !== true || table.options.rowCount !== undefined
}

/**
 * How far into the whole row set this page starts — what a row's position within the rendered
 * model has to be offset by to become an `aria-rowindex`.
 *
 * The same expression covers both pagination modes: client-side, the model holds every row and
 * the page is a window onto it; manual, the model holds the server's slice for that page. In
 * both, the first row of page *n* is the `n · pageSize`-th row of the set. A grid with no
 * pagination slice starts at zero, and so does an infinite one: its model is the whole
 * accumulated set, so a `pageIndex` written into its state — the core starts it at 0, but
 * `table.setPageIndex` can still move it — must not shift a single index.
 */
function resolvePageStartIndex(
	pagination: { pageIndex: number; pageSize: number } | undefined,
	isInfinite = false,
): number {
	if (pagination === undefined || isInfinite) return 0
	return pagination.pageIndex * pagination.pageSize
}

/** Row counts and positions shared by pagination and windowed renderers. */
export const rowSetModel = { hasPartialRowSet, rowTotalOf, hasTrustedRowTotal, resolvePageStartIndex }
