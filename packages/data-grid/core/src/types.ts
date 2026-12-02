/* eslint-disable @typescript-eslint/no-unnecessary-type-arguments */
import type { ColumnDef, FilterFieldDef, SortingFn, SystemColumnDef } from './column/types'
import type { GridOptions } from './create-table/create-table-options'
import type { CreatingConfig } from './features/creating'
import type { AppliedState, DraftConfig } from './features/deferred-apply'
import type { DeletingConfig } from './features/deleting'
import type { EditingConfig } from './features/editing'
import type { FlashingConfig } from './features/flashing/types'
import type { OperatorsConfig } from './features/operators'
import type { RowMove } from './features/ordering'
import type { RowActionsConfig } from './features/row-actions'
import type { FeatureToggle } from './utils/feature-flag'
import type {
	ColumnFiltersState,
	ColumnOrderState,
	ColumnPinningState,
	ColumnSizingState,
	ColumnVisibilityState,
	DebugOptions,
	ExpandedState,
	FilterFn,
	PaginationState,
	RowPinningState,
	RowSelectionState,
	Row,
	RowData,
	Table as TanStackTable,
	TableFeatures,
	TableState,
} from '@tanstack/table-core'

export type { SortingFn } from './column/types'
/**
 * The whole state object of a grid, named for how the grid hands it out.
 *
 * Generic over the registered feature set, like TanStack's `TableState` it aliases: a slice
 * exists on the state only when the feature that owns it is in the set.
 */
export type TableSnapshot<TFeatures extends TableFeatures> = TableState<TFeatures>

/** Single sort entry: column id + direction. Order in the array = sort priority for multi-sort. */
export type SortingStateEntry = { id: string; desc: boolean }
/** Ordered list of sorts. Maps 1:1 to TanStack `state.sorting`. */
export type SortingState = SortingStateEntry[]

/**
 * Gesture that engages multi-column sort.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `event: 'ctrl'` is equally valid and needs no import.
 */
export const MultiSortEvent = {
	/** Shift+click adds the column. The default, and TanStack's. */
	Shift: 'shift',
	/** Ctrl+click (or ⌘+click on macOS) adds the column. */
	Ctrl: 'ctrl',
	/** Every click extends the multi-sort set — no modifier needed. */
	Always: 'always',
} as const

export type MultiSortEvent = (typeof MultiSortEvent)[keyof typeof MultiSortEvent]

/**
 * How a list offers to move one of its entries — the vocabulary every reorderable surface shares.
 *
 * A surface option takes `boolean | ReorderMode`. `true` asks for the best the grid can offer: the
 * grip when a drag adapter is bound (`createDataGrid({ dnd })`), the step pair when none is. `false`
 * turns reordering off on that surface. A named mode asks for that affordance, except that no mode
 * can conjure an adapter: without one, `'drag'` and `'both'` resolve to the step pair alone and the
 * React layer warns in development.
 *
 * The members name the behaviour, never the glyph — the arrows a step pair is drawn with are the
 * kit's business, the way a filter control's look is.
 *
 * Read by `ordering.column.header`, `ordering.column.visibilityMenu`, `ordering.row.controls` and
 * `sorting.multi.reorderable`. Named members for internal reference; the option is typed as the
 * plain string union, so `header: 'step'` needs no import.
 */
export const ReorderMode = {
	/** A grip the entry is dragged by. Needs a drag adapter. */
	Drag: 'drag',
	/** A pair of controls that move the entry one position toward the start or the end. */
	Step: 'step',
	/** The grip and the step pair together. Without a drag adapter, the step pair alone. */
	Both: 'both',
} as const

export type ReorderMode = (typeof ReorderMode)[keyof typeof ReorderMode]

export type MultiSortConfig = {
	/** Cap on simultaneously sorted columns. Unlimited by default. */
	max?: number
	/** Gesture that engages multi-sort. Default: {@link MultiSortEvent.Shift}. */
	event?: MultiSortEvent
	/** Allow removing a single column from the multi-sort set. Default: true. */
	removable?: boolean
	/**
	 * How `<DataGrid.SortMenuTrigger />` lets a user change an entry's priority. Default: `true`.
	 *
	 * An entry's position in the sort is its priority, so moving it changes the table. `true` takes
	 * the grip when a drag adapter is bound and the step pair when none is; a {@link ReorderMode}
	 * names the affordance; `false` leaves the entries where they were added.
	 *
	 * Only the builder reads it — a header click still appends. Under `manual: true` every move is
	 * one `onChange`, so one request.
	 */
	reorderable?: boolean | ReorderMode
}

/**
 * Table-level sorting config.
 *
 * @example Multi-sort capped at 3 columns, ctrl-click
 * ```ts
 * createTable({
 *   data, columns,
 *   sorting: { multi: { max: 3, event: 'ctrl' } },
 * })
 * ```
 *
 * @example Server-side sorting
 * ```ts
 * createTable({
 *   data, columns,
 *   sorting: { manual: true, onChange: (sort) => fetchPage({ sort }) },
 * })
 * ```
 *
 * @example Named sort functions, referenced from `column.sorting.fn`
 * ```ts
 * createTable({
 *   data,
 *   columns: [{ accessorKey: 'priority', sorting: { fn: 'priorityOrder' } }],
 *   sorting: {
 *     fns: { priorityOrder: (a, b, id) => RANK[a.getValue(id)] - RANK[b.getValue(id)] },
 *   },
 * })
 * ```
 */
export type SortingConfig = FeatureToggle & {
	/**
	 * Server-side mode: skip TanStack's sorted row model and rely on externally sorted `data`.
	 *
	 * @example
	 * ```ts
	 * sorting: {
	 *   manual: true,
	 *   onChange: (sort) => fetchUsers({ sort }),
	 * }
	 * ```
	 */
	manual?: boolean
	/**
	 * Force the first click to sort descending. Unset, TanStack infers the direction per column
	 * from its first value: a string column starts ascending, every other type — number, date,
	 * boolean — starts descending.
	 */
	descFirst?: boolean
	/**
	 * Allow a third click to clear the sort. Default: true.
	 *
	 * Named `clearable`, not `removable`: {@link MultiSortConfig.removable} nested one level
	 * below means something else entirely — removing a *column* from the multi-sort set — and
	 * one word for two behaviours is how a config gets misread.
	 */
	clearable?: boolean
	/**
	 * Multi-column sort. `false` (default) = single-column only. `true` = enabled with defaults.
	 *
	 * @example Cap at 2 columns, hold ⌘/Ctrl to extend
	 * ```ts
	 * sorting: { multi: { max: 2, event: 'ctrl' } }
	 * ```
	 */
	multi?: boolean | MultiSortConfig
	/**
	 * Named sort functions, addressable from `column.sorting.fn` by id.
	 *
	 * @example
	 * ```ts
	 * sorting: {
	 *   fns: {
	 *     priorityRank: (a, b, id) => RANK[a.getValue(id)] - RANK[b.getValue(id)],
	 *   },
	 * }
	 * ```
	 */
	fns?: Record<string, SortingFn>
	/**
	 * Called whenever sort state changes. Receives the resolved {@link SortingState}.
	 *
	 * @example
	 * ```ts
	 * sorting: { onChange: (sort) => router.push({ query: { sort } }) }
	 * ```
	 */
	onChange?: (sorting: SortingState) => void
}

export type FilteringConfig = FeatureToggle & {
	/**
	 * Server-side column filtering: the grid stops filtering rows itself and hands
	 * the filter state to {@link FilteringConfig.onChange}.
	 *
	 * Shares one TanStack switch with {@link GlobalFilteringConfig.manual} — setting
	 * either one turns client-side filtering off for both axes.
	 */
	manual?: boolean
	/**
	 * Operator selectors for the whole table — the switch.
	 *
	 * - omitted — per-column opt-in only: a column gets an operator selector iff its own
	 *   `filtering.operators` says so
	 * - `true` — every filterable column gets one, offering its cell type's set from the grid's
	 *   {@link TableConfig.operators}; a column whose type has no set keeps a plain filter
	 * - `false` — no column gets one; `column.filtering.operators` is ignored, wherever it
	 *   says otherwise
	 *
	 * Which operators exist is not said here: that is the grid's `operators`, by cell type. A column
	 * overrides the table in both directions: `operators: false` opts one column out of a
	 * table-wide `true`, and `operators: { items }` narrows what it offers.
	 */
	operators?: boolean
	/**
	 * Enable faceted row models (unique values + counts) for columns that opt in via
	 * `column.filtering.faceted` or for all filterable columns when `true`. Used by
	 * multi-select filters to display per-option counts. Default: false (no faceted
	 * row models attached — keeps `@tanstack/table-core` tree-shakable).
	 */
	faceted?: boolean
	/**
	 * Filterable fields of the server query that are not columns — see {@link FilterFieldDef}.
	 *
	 * Each is offered beside the filterable columns by every filter surface (`FilterPanel`,
	 * `useFilters()`, `<DataGrid.Filter id>`, the active-filters strip), and its value is stored in
	 * `columnFilters` under its `id`, so {@link FilteringConfig.onChange} receives columns and fields
	 * in one array.
	 *
	 * Server-side only: without `manual: true` the fields are not offered, and development builds
	 * warn once. An `id` that repeats a column's (system columns included) or another field's is
	 * an error when the table is created.
	 *
	 * @example
	 * ```ts
	 * filtering: {
	 *   manual: true,
	 *   onChange: fetchOrders,
	 *   fields: [
	 *     { id: 'warehouse', header: 'Warehouse', cell: { type: 'select', config: { items } }, filtering: { operators: true } },
	 *   ],
	 * }
	 * ```
	 */
	fields?: FilterFieldDef[]
	/**
	 * Called whenever the column-filters state changes. Receives the resolved
	 * {@link ColumnFiltersState}. Use this to mirror filter state into the URL
	 * or fetch server-side filtered data.
	 *
	 * @example
	 * ```ts
	 * filtering: { onChange: (filters) => router.push({ query: { filters } }) }
	 * ```
	 */
	onChange?: (columnFilters: ColumnFiltersState) => void
}

/**
 * Global filter function signature. Compatible with TanStack `FilterFn`.
 * Receives the row, the column id being inspected, the user-entered value, and
 * an `addMeta` callback for stashing match metadata (e.g. for highlighting).
 */
export type GlobalFilterFn<TFeatures extends TableFeatures, TRow extends RowData = RowData> = FilterFn<TFeatures, TRow>

/**
 * The match functions available to global search by name.
 *
 * A closed set, and one the grid was previously passing through as a bare `string`: the value
 * is handed to TanStack, which resolves it against its own built-in filter functions, so a
 * typo — `'includesStrings'` — compiled, silently fell back to TanStack's `'auto'`, and
 * changed what the search box matched with no error anywhere.
 *
 * Named members for internal reference; the option is typed as {@link GlobalFilterFnId}, so
 * `fn: 'includesString'` is equally valid and needs no import. The same shape
 * `column.sorting.fn` uses for {@link BuiltInSortingFn}, and for the same reason.
 */
export const BuiltInGlobalFilterFn = {
	/** Case-insensitive substring match. The default. */
	IncludesString: 'includesString',
	/** Case-sensitive substring match. */
	IncludesStringSensitive: 'includesStringSensitive',
	/** Case-insensitive whole-value equality. */
	EqualsString: 'equalsString',
	/** Case-sensitive whole-value equality. */
	EqualsStringSensitive: 'equalsStringSensitive',
	/** The row value is an array containing the search value. */
	ArrIncludes: 'arrIncludes',
	/** The row value is an array containing all of the search values. */
	ArrIncludesAll: 'arrIncludesAll',
	/** The row value is an array containing some of the search values. */
	ArrIncludesSome: 'arrIncludesSome',
	/** Strict `===` against the raw row value. */
	Equals: 'equals',
	/** Loose `==` against the raw row value. */
	WeakEquals: 'weakEquals',
	/** Numeric range — the search value is a `[min, max]` tuple. */
	InNumberRange: 'inNumberRange',
} as const

export type BuiltInGlobalFilterFn = (typeof BuiltInGlobalFilterFn)[keyof typeof BuiltInGlobalFilterFn]

/**
 * A global-search match function by name: a built-in, or an id registered through
 * {@link GlobalFilteringConfig.fns}. The `string & {}` tail keeps a registry id assignable
 * while preserving autocomplete for the built-ins.
 */
export type GlobalFilterFnId = BuiltInGlobalFilterFn | (string & {})

/**
 * Table-level global search (cross-column) config.
 *
 * @example Enable with default `includesString` substring match
 * ```ts
 * createTable({ data, columns, globalFiltering: true })
 * ```
 *
 * @example Provide a custom inline filter function
 * ```ts
 * createTable({
 *   data, columns,
 *   globalFiltering: {
 *     fn: (row, columnId, value) =>
 *       String(row.getValue(columnId)).toLowerCase().includes(String(value).toLowerCase()),
 *   },
 * })
 * ```
 *
 * @example Reference a function from the registry by id
 * ```ts
 * createTable({
 *   data, columns,
 *   globalFiltering: {
 *     fns: { fuzzy: rankItem },
 *     fn: 'fuzzy',
 *   },
 * })
 * ```
 */
export type GlobalFilteringConfig<TFeatures extends TableFeatures> = FeatureToggle & {
	/**
	 * Server-side global search: the grid stops filtering rows itself and hands the
	 * search value to {@link GlobalFilteringConfig.onChange}, expecting the data it
	 * receives back to already be filtered.
	 *
	 * TanStack exposes a **single** `manualFiltering` switch covering both column
	 * filters and global search, so this option and {@link FilteringConfig.manual}
	 * feed the same flag: setting either one turns client-side filtering off for
	 * **both** axes. The two cannot be gated independently.
	 */
	manual?: boolean
	/**
	 * Function applied during global search.
	 * - {@link GlobalFilterFnId} — resolved against the {@link GlobalFilteringConfig.fns}
	 *   registry first, then as a {@link BuiltInGlobalFilterFn}.
	 * - {@link GlobalFilterFn} — used inline.
	 *
	 * Default: {@link BuiltInGlobalFilterFn.IncludesString} (case-insensitive substring).
	 */
	fn?: GlobalFilterFnId | GlobalFilterFn<TFeatures>
	/**
	 * Named global filter functions, addressable from {@link GlobalFilteringConfig.fn} by id.
	 */
	fns?: Record<string, GlobalFilterFn<TFeatures>>
	/**
	 * Called whenever the global-search value changes. Receives the current
	 * global filter (typically a string). Use this to mirror search state into
	 * the URL or fetch server-side data.
	 *
	 * @example
	 * ```ts
	 * globalFiltering: { onChange: (q) => router.push({ query: { q } }) }
	 * ```
	 */
	onChange?: (globalFilter: unknown) => void
}

/**
 * Direction of an infinite-scroll load.
 *
 * Named members for internal reference; the plain string union is what callers see, so
 * `direction === 'forward'` is equally valid and needs no import.
 */
export const LoadMoreDirection = {
	/** Load the next page (scroll down / append). Implemented. */
	Forward: 'forward',
	/**
	 * Load the previous page (scroll up / prepend). **Reserved for v2**: the member exists so
	 * the API can grow without a breaking change; v1 only ever emits
	 * {@link LoadMoreDirection.Forward} and performs no scroll-anchoring.
	 */
	Backward: 'backward',
} as const

export type LoadMoreDirection = (typeof LoadMoreDirection)[keyof typeof LoadMoreDirection]

/**
 * Infinite-scroll request status, held in `state.infinite`. **100% grid-owned** —
 * every field is written only by the grid (the React layer via `setInfiniteStatus`
 * around the `onLoadMore` promise). The user-owned descriptor `hasNextPage` lives in
 * {@link PaginationConfig} (it describes server data, like `pageCount`/`rowCount`), not
 * here — so this slice never mixes ownership.
 *
 * `*Previous*` fields are reserved for v2 (backward / prepend); inert in v1.
 */
export type InfiniteState = {
	isFetchingNextPage: boolean
	isFetchingPreviousPage: boolean
	error: { direction: LoadMoreDirection; error: unknown } | null
}

/**
 * Loading-status slice, held in `state.loading`. **User-owned / fully controlled** —
 * the consumer feeds it through the controlled `state.loading` option or seeds it through
 * `initialState.loading`. The grid **never writes** this slice;
 * there is no single-writer setter and no grid-owned derived alias. Typically fed
 * straight from a data library's query status (React Query / SWR) or local `useState`.
 *
 * Both inputs take a **partial** object: name only the fields you have — `{ isPending }` for a
 * list loaded once — and the rest default to `false`, with `error` defaulting to `null`. The
 * slice the table holds, and every selector and `onStateChange` reads, always carries all four
 * fields and only those, so a TanStack Query result passes through whole. A status object with
 * none of the three flags (an SWR response) is not recognised, and warns in development.
 *
 * Rendering intent per field (the grid derives what to show from these):
 * - `isPending` — no data yet (first load) → full-body **skeleton**.
 * - `isFetching` — a background refetch is in flight while data is already on screen
 *   → **refetch overlay**.
 * - `isError` / `error` — the last load/refetch failed → **error status**, read from
 *   the store to render a fallback (`isError` is the flag, `error` the thrown value).
 *
 * Incremental infinite-scroll status lives separately in {@link InfiniteState}.
 */
export type LoadingState = {
	isPending: boolean
	isFetching: boolean
	isError: boolean
	error: unknown
}

/**
 * The server-total descriptor, as a genuine either/or.
 *
 * Both forms exist because both kinds of API exist: one returns how many rows match, the other
 * only how many pages there are. `rowCount` is the better one where it is available — TanStack
 * derives `pageCount` from it (`rowCount` ÷ `pageSize`, ceiling), `table.getRowCount()` returns
 * it, and the footer can say "1–10 of 137" instead of just "page 1 of 14".
 *
 * Supplying both is a contradiction waiting to drift apart, so the union forbids it rather than
 * leaving "not both" as a sentence in the docs.
 */
export type PaginationTotals = { rowCount?: number; pageCount?: never } | { pageCount?: number; rowCount?: never }

/**
 * What pagination *does* — not how it looks, hence `mode` rather than `variant`. How the
 * pagination bar *looks* is `PaginationVariant`, a separate option on the React adapter.
 *
 * "Footer" is deliberately not used for it anywhere in this API: that word belongs to the
 * `<tfoot>` summary row — `column.footer`, `column.footerClassName`, `align.footer`,
 * `<DataGrid.Footer />` — and one word for two rows is how a reader ends up in the wrong one.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `mode: 'infinite'` is equally valid and needs no import.
 */
export const PaginationMode = {
	/** Classic pagination bar over a paged row model. The default. */
	Pages: 'pages',
	/**
	 * Infinite scroll — mutually exclusive with the pagination bar. The grid is **event-only**:
	 * it calls {@link PaginationConfig.onLoadMore} at a load edge and the consumer appends rows.
	 *
	 * Every accumulated row is shown, whatever the feature set registers — `paginatedRowModel`
	 * included, so one set serves a paged grid and an infinite one. It starts at `pageIndex` 0.
	 */
	Infinite: 'infinite',
} as const

export type PaginationMode = (typeof PaginationMode)[keyof typeof PaginationMode]

export type PaginationConfig = FeatureToggle &
	PaginationTotals & {
		manual?: boolean
		pageSize?: number
		/**
		 * Called whenever the pagination state changes (page index or size). Receives
		 * the resolved {@link PaginationState}. Use this to mirror state into the URL
		 * or fetch the next page from the server.
		 *
		 * @example
		 * ```ts
		 * pagination: {
		 *   manual: true,
		 *   onChange: ({ pageIndex, pageSize }) => fetchPage({ pageIndex, pageSize }),
		 * }
		 * ```
		 */
		onChange?: (pagination: PaginationState) => void
		/**
		 * Pagination mode. Default: {@link PaginationMode.Pages}. In
		 * {@link PaginationMode.Infinite} the grid is **event-only**: it calls
		 * {@link PaginationConfig.onLoadMore} when a load edge is reached, and the consumer
		 * appends rows via `table.appendData(rows)`.
		 *
		 * The mode is runtime config, not a feature-set decision: infinite mode shows every
		 * accumulated row even with `paginatedRowModel` registered (the table runs with
		 * `manualPagination: true`), and it starts at `pageIndex` 0 — a seeded index is
		 * overridden, with a development warning.
		 */
		mode?: PaginationMode
		/**
		 * Infinite mode only. Controlled flag declaring whether more rows can be loaded
		 * forward (scroll down). A **server-data descriptor** (like `pageCount`/`rowCount`),
		 * so it is an option, not table state — only the consumer's API knows it. The React
		 * layer reads it reactively to drive the loader / load-more control.
		 */
		hasNextPage?: boolean
		/**
		 * Infinite mode only. **Reserved for v2** (backward / prepend). Inert in v1.
		 */
		hasPreviousPage?: boolean
		/**
		 * Infinite mode only. Called when a load edge is reached (auto trigger) or the
		 * "Load more" control is activated (manual trigger). Fetch the page and append rows
		 * with `table.appendData(rows)`. The returned promise drives `isFetchingNextPage`;
		 * a rejection surfaces `state.infinite.error` with a retry affordance. v1 always
		 * passes {@link LoadMoreDirection.Forward}.
		 *
		 * Prefer returning a promise so the loading indicator tracks the real request.
		 * A `void` return still flips `isFetchingNextPage` on, then off on the next
		 * microtask — so a synchronous handler shows a brief spinner flash.
		 */
		onLoadMore?: (ctx: { direction: LoadMoreDirection }) => Promise<void> | void
	}

/**
 * Selection config, generic over the adapter's node type.
 *
 * `TNode` is what {@link SystemColumnDef.header} may return — `unknown` in core, which renders
 * nothing and only carries the def through. The React adapter binds it to `ReactNode`, so a
 * replacement select-all header is checked like any other column header. The same parameter,
 * under the same name and for the same reason, is on {@link ExpandingConfig} and
 * {@link RowActionsConfig}: one system-column vocabulary, one node type across all three.
 */
export type SelectionConfig<
	TFeatures extends TableFeatures,
	TRow extends object = object,
	TNode = unknown,
> = FeatureToggle & {
	/**
	 * Called when row selection changes.
	 *
	 * The slice comes first, like every other feature's `onChange`, so a controlled grid can
	 * hand it straight back through `state.rowSelection`. The selected ids follow as a
	 * convenience — deriving them is the common case and `Object.keys(...).filter(...)` at every
	 * call site is noise.
	 */
	onChange?: (rowSelection: RowSelectionState, rowIds: string[]) => void
	/**
	 * Allow selecting more than one row. Default: true.
	 *
	 * Named `multi`, not `multiple`, to match {@link SortingConfig.multi} — "more than one of
	 * this feature at a time" is one concept and gets one word across the config.
	 *
	 * `false` drops `enableMultiRowSelection`, so selecting a row clears the previous one, and
	 * the React layer renders no select-all checkbox in the selection column's header — there
	 * is nothing for it to select.
	 */
	multi?: boolean
	/** Keep selected rows’ original records across data updates. Default: false. */
	keepRows?: boolean
	/**
	 * Presentation of the auto-injected `__selection__` column — its width, which edge it
	 * pins to, its alignment. See {@link SystemColumnDef}.
	 */
	column?: SystemColumnDef<TFeatures, TRow, TNode>
}

/**
 * What expanding *does* — not how it looks, hence `mode` rather than `variant`.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `mode: 'tree'` is equally valid and needs no import.
 */
export const ExpandingMode = {
	/** Each row can open a detail panel rendered below it. The default. */
	SubContent: 'sub-content',
	/** Rows nest: sub-rows are extracted from the row itself and indented under their parent. */
	Tree: 'tree',
} as const

export type ExpandingMode = (typeof ExpandingMode)[keyof typeof ExpandingMode]

/**
 * Expanding config, generic over the type of {@link ExpandingConfig.component}.
 *
 * `TRenderExpanded` exists so an adapter can narrow the one framework-bound field without
 * restating the rest of the config. The React adapter's `ReactExpandingConfig<TRow>` is
 * nothing but `ExpandingConfig<TRow, ComponentType<ExpandedRowProps<TRow>>>`, so a field
 * added here reaches React automatically — the hand-copied React twin this replaced could
 * only ever drift.
 */
export type ExpandingConfig<
	TFeatures extends TableFeatures,
	TRow extends object = object,
	TRenderExpanded = unknown,
	TNode = unknown,
> = FeatureToggle & {
	/** What expanding does. Default: {@link ExpandingMode.SubContent}. */
	mode?: ExpandingMode
	/** Tree mode: sub-row extractor. Auto-detects `row.children` when omitted. */
	getSubRows?: (row: TRow, index: number) => TRow[] | undefined
	/**
	 * Sub-content mode: per-row expandability callback.
	 * When omitted and `expanding.component` is provided, every row is expandable.
	 */
	getRowCanExpand?: (row: Row<TFeatures, TRow>) => boolean
	/**
	 * Sub-content mode: the detail-panel renderer.
	 *
	 * Defaults to `unknown` here — core is framework-agnostic and never calls it, it only
	 * carries it through to whichever adapter mounts the panel.
	 */
	component?: TRenderExpanded
	/** Called whenever the expanded set changes. Receives the resolved {@link ExpandedState}. */
	onChange?: (expanded: ExpandedState) => void
	/**
	 * Presentation of the auto-injected `__expand__` chevron column — its width, which edge it
	 * pins to, its alignment. See {@link SystemColumnDef}.
	 */
	column?: SystemColumnDef<TFeatures, TRow, TNode>
}

/**
 * How many columns carry the grouping labels — not how they look, hence `mode` rather than
 * `variant`, like {@link ExpandingMode}.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `mode: 'multiple'` is equally valid and needs no import.
 */
export const GroupingMode = {
	/** Every level in one `__group__` column, nesting shown by indentation. The default. */
	Single: 'single',
	/** One `__group__` column per active level. */
	Multiple: 'multiple',
} as const

export type GroupingMode = (typeof GroupingMode)[keyof typeof GroupingMode]

/**
 * Row grouping: rows collapse into synthetic group rows keyed by one or more columns' values.
 *
 * Two axes, both wanted: `by` seeds the grouping an author wants, and `enabled` decides whether
 * the user may change it afterwards through the column menu or `<DataGrid.GroupByBar />`.
 *
 * Grouping is **not** how a column is totalled — that is the separate `aggregation` column
 * option, which works with `rowAggregationFeature` alone and needs no grouped row model. A grid
 * that only wants a footer total must not pay for `createGroupedRowModel()`.
 */
export type GroupingConfig<
	TFeatures extends TableFeatures,
	TRow extends object = object,
	TNode = unknown,
> = FeatureToggle & {
	/** Starting grouping levels, outermost first. Column ids. */
	by?: string[]
	/** How many columns carry the labels. Default: {@link GroupingMode.Single}. */
	mode?: GroupingMode
	/**
	 * Presentation of the auto-injected `__group__` column — its width, which edge it pins to,
	 * its alignment. See {@link SystemColumnDef}.
	 */
	column?: SystemColumnDef<TFeatures, TRow, TNode>
	/**
	 * Reads a group row's children. Writing it says the rows arrive **already grouped**, as a
	 * tree.
	 *
	 * It has to be here rather than on the row model, because the tree must exist in the *core*
	 * row model — built before any grouped model runs — so reading children is a table option.
	 * Pair it with `groupedRowModel: createManualGroupedRowModel()`: the model is what stops the
	 * grid grouping the rows a second time, and this is what lets it see the hierarchy.
	 *
	 * Deliberately **not** `expanding.getSubRows`. That one is wired only under
	 * `expanding.mode: 'tree'`, and writing an `expanding` config injects the `__expand__`
	 * column — a second chevron column a server-grouped grid does not want, since the `__group__`
	 * cell carries its own.
	 */
	getSubRows?: (row: TRow, index: number) => TRow[] | undefined
	/** Called whenever the grouping levels change. Receives the full list, outermost first. */
	onChange?: (grouping: string[]) => void
}

export type VisibilityConfig = FeatureToggle & {
	/**
	 * Called whenever column visibility changes. Receives the resolved {@link ColumnVisibilityState}.
	 * Use it to persist which columns a user hid.
	 */
	onChange?: (visibility: ColumnVisibilityState) => void
}

/**
 * Column reordering: which columns sit where, as the user arranges them.
 *
 * Distinct from {@link SortingConfig}, which orders **rows**, and from
 * {@link VisibilityConfig}: hiding a column does not move it. A hidden column keeps its place in
 * the order and comes back to it, which is exactly why the two are separate slices rather than
 * one list of visible columns.
 */
export type ColumnOrderingConfig = FeatureToggle & {
	/**
	 * Called whenever the column order changes. Receives the full order as ids, in visual order
	 * — never a partial list: TanStack reads a partial `columnOrder` as "these first, then the
	 * rest as declared", so a partial write would quietly reorder columns nobody touched.
	 */
	onChange?: (columnOrder: ColumnOrderState) => void
	/**
	 * How the header offers a move. Default: `true`.
	 *
	 * `'drag'` makes header cells draggable by a grip the built-in header cell places before the
	 * label; `'step'` puts the one-step move pair in the column menu; `'both'` does both. `true` takes
	 * the grip when a drag adapter is bound and the menu pair when none is, so the header never
	 * offers the same move twice; `false` offers neither, while the column stays movable from the
	 * panel and through `Alt+Arrow`. See {@link ReorderMode} for how a mode resolves without an
	 * adapter.
	 *
	 * | Written            | With an adapter | Without one |
	 * | ------------------ | --------------- | ----------- |
	 * | `true` / omitted   | grip            | menu pair   |
	 * | `'drag'`           | grip            | menu pair   |
	 * | `'step'`           | menu pair       | menu pair   |
	 * | `'both'`           | grip, menu pair | menu pair   |
	 * | `false`            | neither         | neither     |
	 */
	header?: boolean | ReorderMode
	/**
	 * Offer a move affordance in the Columns toggle as well, which then becomes a column
	 * panel: it lists **every** non-system leaf column rather than only the hideable ones, so
	 * that the list reads as the column order itself and a step lands on the row next to it.
	 *
	 * A column the author locked with `visibility: false` is listed but its toggle is not
	 * offered — the invariant that such a column can never be hidden is untouched, and the row
	 * is there because the column still has a place in the order and may still be moved.
	 *
	 * Opt-in, default `false`: the Columns toggle is a visibility control in every grid written
	 * so far, and gaining a second job is a change those grids did not ask for.
	 *
	 * The value resolves by the table on {@link ColumnOrderingConfig.header}: `true` takes the grip
	 * when a drag adapter is bound and the step pair when none is, so a panel never offers the same
	 * move twice, and `'both'` asks for the two together. The **wide list** is not an affordance —
	 * it follows from the author asking for an ordering panel at all, under any mode.
	 */
	visibilityMenu?: boolean | ReorderMode
}

/**
 * Row reordering: the order the user arranges rows into, one step at a time.
 *
 * `onChange` selects the **mode** rather than gating the feature:
 *
 * - omitted — uncontrolled. The grid keeps a `rowOrder` of its own, and an adapter renders the
 *   moved order through `applyRowOrder`.
 * - supplied — controlled. The grid stores nothing and only reports each move; the application
 *   reorders its own data, or sends the move to a server.
 *
 * Distinct from {@link SortingConfig}, which also orders rows but computes that order from the
 * data. The two cannot both be in force, so a move is unavailable while a sort is applied.
 */
export type RowOrderingConfig = FeatureToggle & {
	/**
	 * Called whenever the user moves a row. Its presence switches the feature to controlled.
	 *
	 * Receives one {@link RowMove}, not the full order {@link ColumnOrderingConfig} emits: a
	 * grid always knows every column, but under server-driven pagination it holds one page of
	 * rows and cannot name the order of the rest.
	 */
	onChange?: (move: RowMove) => void
	/**
	 * How a row offers a move. Default: `'both'`.
	 *
	 * `'drag'` gives the row a grip, in the `__drag__` column; `'step'` puts the one-step move pair
	 * in the row's actions menu; `'both'` does both. `true` takes the grip when a drag adapter is
	 * bound and the menu pair when none is, so a row never offers the same move twice; `false`
	 * offers neither, while the row stays movable through `Alt+ArrowUp` / `Alt+ArrowDown`. See
	 * {@link ReorderMode} for how a mode resolves without an adapter.
	 *
	 * | Written            | With an adapter | Without one |
	 * | ------------------ | --------------- | ----------- |
	 * | `'both'` / omitted | grip, menu pair | menu pair   |
	 * | `true`             | grip            | menu pair   |
	 * | `'drag'`           | grip            | menu pair   |
	 * | `'step'`           | menu pair       | menu pair   |
	 * | `false`            | neither         | neither     |
	 *
	 * **The default is `'both'`, not the `true` {@link ColumnOrderingConfig.header} defaults to, and
	 * the difference is deliberate.** The menu pair is the single-pointer alternative to dragging
	 * that WCAG 2.2 2.5.7 (Dragging Movements) asks for, and a row has nowhere else to put one: a
	 * column can also be moved from the column panel, a row cannot. `Alt+Arrow` does not stand in
	 * for it — it is a keyboard path, not a pointer one, and the heroui kit's rows do not receive it
	 * at all (React Aria's `Row` does not forward `onKeyDown`). So the grid keeps the pair unless an
	 * author takes it out, and it is also what every grid with an adapter already rendered. Write
	 * `true` or `'drag'` for the grip alone — having provided a pointer alternative of one's own.
	 *
	 * The grip is drawn by the grid only in its own column: with `column: false` a mode with a grip
	 * leaves `<DataGrid.RowDragHandle />` working wherever the author placed it, and `'step'` or
	 * `false` makes that handle render nothing.
	 */
	controls?: boolean | ReorderMode
	/**
	 * Presentation of the auto-injected `__drag__` column — the drag handle's own column, first in
	 * the row, pinned at the start edge and fixed in width. See {@link SystemColumnDef}.
	 *
	 * The column exists only when the grid can actually drag: row ordering on, a drag adapter
	 * bound with `createDataGrid({ dnd })`, **and** a {@link RowOrderingConfig.controls} mode with a
	 * grip. Without an adapter rows move through the actions menu, and an empty column would only
	 * take width.
	 *
	 * `false` leaves the column out, for a grid that places `<DataGrid.RowDragHandle />` itself —
	 * in a column's `cell.component`, or through a row's render function.
	 *
	 * Row-erased rather than generic over the row like its siblings on `selection` / `expanding`:
	 * the column renders no row value, and `ordering` is not generic.
	 */
	column?: false | SystemColumnDef<TableFeatures>
}

/**
 * Ordering, grouped per axis the way {@link PinningConfig} is — the two are independent
 * features over two state slices, so each carries its own `onChange`.
 *
 * A bare `ordering: true` means **columns only**, and keeps meaning that. An axis turns on by
 * being named, so upgrading cannot hand an existing grid an affordance nobody asked for.
 */
export type OrderingConfig = FeatureToggle & {
	/** Column reordering. `true` = enabled, or {@link ColumnOrderingConfig} for `onChange`. */
	column?: boolean | ColumnOrderingConfig
	/** Row reordering. `true` = enabled uncontrolled, or {@link RowOrderingConfig} for `onChange`. */
	row?: boolean | RowOrderingConfig
}

export type ColumnPinningConfig = FeatureToggle & {
	/** Called whenever column pinning changes. Receives the resolved {@link ColumnPinningState}. */
	onChange?: (columnPinning: ColumnPinningState) => void
}

export type RowPinningConfig = FeatureToggle & {
	top?: boolean
	bottom?: boolean
	/** Called whenever row pinning changes. Receives the resolved {@link RowPinningState}. */
	onChange?: (rowPinning: RowPinningState) => void
}

/**
 * Pinning groups two independent features over two separate state slices, so each carries its
 * own `onChange` rather than the group carrying one callback for both.
 */
export type PinningConfig = FeatureToggle & {
	/** Enable column pin UI (ColumnMenu in headers). */
	column?: boolean | ColumnPinningConfig
	/** Enable row pinning. `true` = top+bottom, or fine-grained RowPinningConfig. */
	row?: boolean | RowPinningConfig
}

export type RowVirtualizationConfig = FeatureToggle & {
	/** Estimated row height in px used by the virtualizer. Default: 50. */
	estimateSize?: number | ((index: number) => number)
	/** Extra rows rendered outside the visible viewport. Default: 5. */
	overscan?: number
}

export type VirtualizationConfig = FeatureToggle & {
	row?: boolean | RowVirtualizationConfig
	// column virtualization — reserved for future
}

/**
 * When a resize drag commits the new width.
 *
 * The two member values are `'onChange'` / `'onEnd'` — TanStack's `columnResizeMode` vocabulary,
 * kept verbatim **on purpose**, unlike `size`/`minSize`/`maxSize` (folded into `width`) or
 * `sortUndefined`'s `-1`/`1` (replaced by `'first'`/`'last'`). This is a **settled decision, not
 * an oversight**: these two names are what every TanStack Table user already knows this option
 * by, they read correctly on their own, and renaming them would buy a fresh vocabulary for a
 * setting nobody has to translate. That it sits beside the feature's own `onChange` callback is
 * noted and accepted — `mode` says which of the two you are reading.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `mode: 'onEnd'` is equally valid and needs no import.
 */
export const ColumnResizeMode = {
	/** The width follows the pointer live, every frame of the drag. The default. */
	OnChange: 'onChange',
	/** The width updates once, on mouse release. */
	OnEnd: 'onEnd',
} as const

export type ColumnResizeMode = (typeof ColumnResizeMode)[keyof typeof ColumnResizeMode]

/**
 * Text direction the grid is laid out in.
 *
 * A fact about the **whole grid**, so it lives once, at the root of {@link TableConfig}. It was
 * `resizing.direction`, which made a grid-wide property look like a resize setting: column
 * alignment already flips on its own (`align` is logical — `'start'` / `'end'` — and the
 * structural stylesheet emits `text-start` / `text-end`), so an RTL grid that never enabled
 * resizing had nowhere to say so, and one that did had to know that the resize drag was the
 * single thing not inferring it.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `direction: 'rtl'` is equally valid and needs no import.
 */
export const GridDirection = {
	/** Left-to-right. The default. */
	Ltr: 'ltr',
	/** Right-to-left. */
	Rtl: 'rtl',
} as const

export type GridDirection = (typeof GridDirection)[keyof typeof GridDirection]

export type ResizingConfig = FeatureToggle & {
	/** Resize mode. Default: {@link ColumnResizeMode.OnChange}. */
	mode?: ColumnResizeMode
	/**
	 * Called whenever a column's width changes. Receives the resolved {@link ColumnSizingState}.
	 * Fires on the committed sizes, not on the transient drag info.
	 */
	onChange?: (columnSizing: ColumnSizingState) => void
}

/**
 * Seedable subset of {@link TableState} for {@link TableConfig.initialState}.
 *
 * Excludes the three write features' slices — `editing`, `creating` and `deleting` — these are
 * transient per-open-form/dialog state that each feature re-initialises whenever it opens
 * (`creating.start()`, an edit start, a delete request), hard-resetting to its own defaults and
 * ignoring whatever was seeded. Seeding "start already editing/creating/deleting" is not a
 * meaningful thing to express, so it's forbidden at the type level rather than silently ignored
 * at runtime. To seed values for a create form, use {@link CreatingConfig.defaultValues} (table
 * level) or a column's `creating.defaultValue` (per-column), not `initialState`.
 */
export type InitialTableState<TFeatures extends TableFeatures> = Omit<
	Partial<TableState<TFeatures>>,
	'editing' | 'creating' | 'deleting' | 'pagination' | 'loading'
> & {
	/**
	 * Seeded per key, unlike every other slice but `loading`. `Partial<TableState>` only makes the slice
	 * itself optional — TanStack's `PaginationState` still requires **both** `pageIndex` and
	 * `pageSize`, so a deep link that only wants to open on page 3 had to restate a `pageSize`
	 * it has no opinion about, and restating it wrong silently overrode
	 * {@link PaginationConfig.pageSize}.
	 *
	 * Whichever key is omitted keeps its resolved default: `pageIndex: 0`, and `pageSize` from
	 * {@link PaginationConfig.pageSize}.
	 *
	 * `pageSize` is therefore settable from two places, and that is deliberate:
	 * {@link PaginationConfig.pageSize} is where an author *states* the size, this is where a
	 * deep link *restores* the one the user picked. Write both and the seed wins — `createTable`
	 * warns in development rather than leaving it to be noticed by a page that opens on a size
	 * nobody asked for.
	 *
	 * With {@link TableConfig.pagination} off the seed is kept in state and slices nothing; it
	 * takes effect once pagination is switched on.
	 */
	pagination?: Partial<PaginationState>
	/**
	 * Seeded per field, for the same reason as {@link InitialTableState.pagination}: the slice
	 * requires all four of `isPending` / `isFetching` / `isError` / `error`, and a grid that only
	 * opens in the pending state had to restate three fields it has no opinion about.
	 *
	 * Whichever field is omitted keeps its default — `false` for a flag, `null` for `error` — and
	 * the slice the table holds always carries all four. Keys outside those four are dropped.
	 */
	loading?: Partial<LoadingState>
	/**
	 * A restored draft — the pending query the user had composed when the page was last left.
	 *
	 * **Seed-only, and not a state slice.** The live `sorting` / `columnFilters` / `globalFilter`
	 * carry a pending draft while the table is running and `applied` carries what was last
	 * emitted; this key is only the name those two are seeded from at construction, and
	 * `draftFeature.getInitialState` strips it before the table mints atoms. Seeding it makes a
	 * grid come back dirty; omitting it starts the live axes at the applied seed.
	 *
	 * This lives on **our** config rather than being declaration-merged into TanStack's
	 * `InitialTableState`, as it was under v8 — v9 has no such interface to merge into, and it was
	 * always our key rather than theirs.
	 *
	 * Ignored unless `draftFeature` is registered and {@link TableConfig.draft} is on.
	 */
	draft?: Partial<AppliedState>
}

/**
 * Table-level aggregation — the half a column cannot state.
 *
 * A column says *what* is totalled (`aggregation.fn`) and *how the total looks*
 * (`aggregation.component`). Neither can carry a value the server computed, because columns are
 * declared once — `createColumns` at module scope, in every example in the docs — while a total
 * changes with every response. So a supplied total lives here, beside the other per-response
 * server data (`data`, `pagination.rowCount`).
 *
 * Deliberately **not** a {@link FeatureToggle}. Every sibling config has `enabled`, and here it
 * would lie: this key governs supplied totals, while what a reader would expect
 * `aggregation.enabled: false` to switch off is every column's aggregate — including the group
 * subtotals that come from a group row's own fields and owe nothing to this object.
 */
export type AggregationConfig = {
	/**
	 * Never compute a total on the client.
	 *
	 * Without it, `column.getAggregationValue()` totals the rows the client holds — which under
	 * `filtering.manual` or `pagination.manual` is one page, rendering as if it were the dataset.
	 * With it, a totalled column that has no entry in {@link AggregationConfig.totals} renders an
	 * **empty** footer cell instead of a wrong number.
	 */
	manual?: boolean
	/**
	 * Grand total per column id — what the footer of a totalled column shows.
	 *
	 * Group **subtotals** are not here: they arrive as ordinary fields on the group row the server
	 * sent, so they need no option at all. A column needs no `aggregation` of its own for an entry
	 * here to render.
	 */
	totals?: Record<string, unknown>
}

export type TableConfig<TFeatures extends TableFeatures, TRow extends object> = {
	/**
	 * The features registered on this table, built once with `tableFeatures()` from
	 * `@ez-kit/data-grid-core/features`.
	 *
	 * Required, and deliberately without a default. The default could only be the all-in set,
	 * which is what every consumer who never thought about it would then ship — and the point
	 * of composing a set is that a table pays for what it registers.
	 *
	 * Registering a feature does not switch it on. That stays the config's job, so a shared
	 * grid with a wide set can turn half of it off per use site.
	 *
	 * **Configuring a feature the set omits is not a compile error.** Every field below is
	 * declared unconditionally — `sorting?: boolean | SortingConfig` and its siblings — so
	 * `TFeatures` parameterises this type without gating any key on it, and
	 * `{ features: tableFeatures({}), sorting: { multi: { max: 3 } } }` type-checks clean. What
	 * such a config produces is a grid with no `sorting` state slice and no sorting API: the
	 * option is a no-op. The **only** thing that catches it is the development-mode
	 * `REQUIRED_FEATURE` guard in `create-table/create-table-options.ts`, which warns at
	 * construction; there is no backstop behind it.
	 *
	 * An earlier revision of this comment claimed the opposite, and the claim was load-bearing
	 * enough to be worth naming: it described the guard as a safety net under a type-level check
	 * that does not exist. Making the gate real is possible — `tableFeatures()` returns what it
	 * was given, so `typeof features` carries the registered keys, and this type could intersect
	 * a conditional block per feature — but it costs the named `TS2561` diagnostic the guard
	 * catalogue is built around, and `apps/docs/test/docs-option-names.test.ts` cannot resolve
	 * properties through a conditional intersection, so its 430-name coverage would go with it.
	 * It is deliberately a separate piece of work, sized against that docs test.
	 */
	features: TFeatures
	/** TanStack Table debug flags. Set them at creation time to log in development. */
	debug?: DebugOptions<TFeatures>
	/** Unique table key used when the application registers this instance with TanStack Devtools. */
	devtoolsKey?: string
	/**
	 * The filter operators the grid offers, by cell type — see {@link OperatorsConfig}.
	 *
	 * Like `features`, a bundle decision: a kit's prebuilt `DataGrid` passes the ready-made
	 * `defaultOperators` (`@ez-kit/data-grid-core/operators`), and a grid composed through
	 * `createDataGrid` has the operators it was handed and no others. It switches nothing on —
	 * `filtering.operators` does. Across option layers, a layer replaces the set of each cell type
	 * it names and keeps the rest.
	 *
	 * Build the set once — at module scope, or under `useMemo` — and keep each type's list stable:
	 * the layers are re-merged on every render, but a type's array is carried through by reference,
	 * and that array is what a column's operators, and the controls' props, keep their identity by.
	 */
	operators?: OperatorsConfig
	data: TRow[]
	/**
	 * Columns, from `createColumns` / `createColumnHelper` or written inline.
	 *
	 * This slot does **not** check `cell.type` or `cell.config`: the registry is left open here
	 * rather than threaded through `TableConfig`, because a second type parameter that a call site
	 * has to *infer* destroys `TRow` inference at every `createTable({ data, columns })`.
	 *
	 * The check happens one level up, where the registry is already known instead of inferred. A
	 * `createDataGrid` bundle — the kits' prebuilt `DataGrid` among them — types this slot with its
	 * own registry, widened by the grid's own `cellTypes`, so an inline `cell: { type: 'nosuch' }`
	 * is a compile error there and `TRow` is still inferred from `data`. The bare React
	 * `useDataGrid` / `DataGrid` take their registry from a provider at runtime, so they keep this
	 * slot as it is. See `openspec/decisions/0016-bundle-types-inline-columns.md`.
	 */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	columns: ColumnDef<TRow, any, unknown>[]

	/**
	 * Returns a stable string ID for a row.
	 * Defaults to `row.id` when present, otherwise falls back to the array index.
	 */
	getRowId?: (row: TRow, index: number) => string

	/**
	 * Text direction the grid is laid out in. Default: {@link GridDirection.Ltr}.
	 *
	 * A grid-wide fact, declared once. Column alignment is logical and flips on its own; this is
	 * what the behaviours that cannot infer it read — today, the direction a resize drag widens a
	 * column in. It was `resizing.direction`, where a grid with resizing off could not state it
	 * at all.
	 */
	direction?: GridDirection

	/**
	 * Sorting configuration. Falsy (`undefined` or `false`) fully disables sorting:
	 * UI affordances are not rendered and no column sorts — a registered `sortedRowModel` and a
	 * seeded `initialState.sorting` included — regardless of per-column sorting config. Truthy
	 * (`true` or object) enables it and per-column overrides apply.
	 */
	sorting?: boolean | SortingConfig
	/** Server-supplied aggregates. See {@link AggregationConfig}. */
	aggregation?: AggregationConfig
	/**
	 * Highlight a cell when its value changes — for data that arrives by polling or a socket, where
	 * the user has to notice what moved. `true` turns it on in every data column with the default
	 * durations; the object sets them. A column's own `flashing` overrides this either way.
	 *
	 * Compared per row id, so give the grid a `getRowId` (or rows with an `id`): with index-based
	 * ids, a sort compares each cell with another row's value. A cell flashes only while it is
	 * rendered — one that changes off screen shows its new value when it scrolls in, without a
	 * flash. Needs `cellFlashingFeature` in `features`; `table.flashCells()` flashes cells on
	 * demand whether or not this is on.
	 */
	flashing?: boolean | FlashingConfig
	/**
	 * Column-level filtering configuration. Falsy fully disables column filters
	 * (per-column inputs / operator popovers); truthy enables them. Independent
	 * from {@link TableConfig.globalFiltering} — global search is configured separately.
	 *
	 * Off means no column filter applies, whatever the feature set registers: a seeded
	 * `initialState.columnFilters` waits in state and takes effect once filtering is switched on.
	 */
	filtering?: boolean | FilteringConfig
	/**
	 * Global search configuration — cross-column text search backed by a single
	 * filter function. Independent from {@link TableConfig.filtering}: you can
	 * enable global search without column filters, or vice versa, or both.
	 *
	 * - `true` — enable with defaults (`includesString` substring match)
	 * - {@link GlobalFilteringConfig} — fine-grained control
	 * - `false` / omitted — disabled
	 */
	globalFiltering?: boolean | GlobalFilteringConfig<TFeatures>
	/**
	 * Pagination configuration. Falsy (`undefined` or `false`), or an object with
	 * `enabled: false`, leaves the grid unpaged: every row is shown, whatever the feature set
	 * registers — a `paginatedRowModel` in it slices only while the grid paginates client-side.
	 * Truthy pages client-side, or by {@link PaginationConfig.mode} / `manual`.
	 */
	pagination?: boolean | PaginationConfig
	selection?: boolean | SelectionConfig<TFeatures, TRow>
	expanding?: boolean | ExpandingConfig<TFeatures, TRow>
	/**
	 * Row grouping — rows collapse into group rows keyed by one or more columns' values, with
	 * the labels carried by an auto-injected `__group__` column.
	 *
	 * Requires `columnGroupingFeature` **and** `createGroupedRowModel()` in the feature set, and
	 * additionally `rowExpandingFeature` + `createExpandedRowModel()`: a group row is a row with
	 * `subRows`, and expansion is what opens it. Writing this option without them is a
	 * development-mode warning, not a type error — see the FEATURE GUARDS note on
	 * {@link TableConfig.features}.
	 *
	 * Totalling a column is the separate per-column `aggregation` option, which needs neither.
	 *
	 * Off means no rows are grouped, whatever the feature set registers: a seeded
	 * `initialState.grouping` waits in state and takes effect once grouping is switched on.
	 */
	grouping?: boolean | GroupingConfig<TFeatures, TRow>
	/**
	 * Column visibility (hide/show columns). `false` / omitted disables hiding for all
	 * columns; `true` enables it (per-column `visibility` controls still apply).
	 *
	 * The UI config (e.g. the toolbar button) is a React concern and lives on the adapter's
	 * `ReactVisibilityConfig`, which extends this one.
	 */
	visibility?: boolean | VisibilityConfig
	/**
	 * Reordering, per axis.
	 * - `true` — columns only, and it keeps meaning exactly that
	 * - `{ column: true }` — column reordering, spelled out
	 * - `{ column: { onChange } }` — and report the new order
	 * - `{ row: true }` — row reordering, uncontrolled: the grid keeps the order
	 * - `{ row: { onChange } }` — row reordering, controlled: the grid reports each move
	 * - `false` / omitted — nothing moves
	 *
	 * Grouped per axis like {@link PinningConfig}, and for the same reason: reordering rows is
	 * a different feature over a different slice, so it gets its own member and its own
	 * `onChange` rather than sharing one. An axis turns on only by being named, so a grid
	 * written against `ordering: true` cannot silently gain row reordering on an upgrade.
	 */
	ordering?: boolean | OrderingConfig
	/**
	 * Pinning configuration. Column pinning and row pinning are gated independently:
	 * - `true` — enable column menu UI + row pin top+bottom
	 * - `{ column: true }` — column menu only
	 * - `{ row: { top: true } }` — row pin top only
	 * - `false` / omitted — no pinning at all
	 */
	pinning?: boolean | PinningConfig
	virtualization?: boolean | VirtualizationConfig
	/**
	 * Row creation. `false` / omitted disables it; an object enables it **and** supplies the
	 * `onSave` without which there is nothing to enable.
	 *
	 * `true` is accepted for one reason: a defaults layer
	 * ({@link https://ez-kit.dev/docs/data-grid/state/defaults DataGridOptionsProvider} or
	 * `createDataGrid({ defaults })`) can describe how creation *looks* for the whole app —
	 * `mode`, `validateOn` — while only the grid that supplies `onSave` gets the feature.
	 * `creating: true` at such a call site says "yes, this grid too", and the merge keeps the
	 * shared object. Without a resolved `onSave` the feature stays off rather than mounting a
	 * trigger whose commit would call `undefined`.
	 */
	creating?: boolean | CreatingConfig<TRow>
	/** Row editing. Same three-way shape as {@link TableConfig.creating}. */
	editing?: boolean | EditingConfig<TRow>
	/** Row deletion. Same three-way shape as {@link TableConfig.creating}, keyed on `onDelete`. */
	deleting?: boolean | DeletingConfig<TRow>
	/**
	 * Defer application of sorting, column filters and global search. While on,
	 * those three axes accumulate as a draft and reach `onStateChange` only when
	 * `table.draft.apply()` runs — one state change, one request, instead of one
	 * per keystroke. Requires `manual: true` on at least one of the three.
	 *
	 * Named for the thing it produces, like every other feature: the API it turns on is
	 * `table.draft`, the state it seeds is `initialState.draft`, the bar that reports it is
	 * `<DataGrid.ActionBar />` — one bar with a section per concern, selection beside the
	 * pending draft — and the axes are `DraftAxis`. It was `deferredApply`,
	 * which left one feature answering to two words depending on where you touched it.
	 *
	 * The object form exists for the same reason every other feature has one — `enabled: false`
	 * turns off a `draft` that arrived from a defaults layer.
	 */
	draft?: boolean | DraftConfig
	/**
	 * The per-row actions column (`__actions__`), which holds edit, delete and the row-pin
	 * menu — how those are presented, and any application actions of your own.
	 *
	 * The column is injected automatically as soon as any of {@link TableConfig.editing},
	 * {@link TableConfig.deleting}, row pinning or `rowActions.actions` is in play.
	 *
	 * Generic over `TRow` so `actions` receives a typed row. Without the argument the callback
	 * would see `Row<object>` and every consumer would have to cast `row.original` back —
	 * which is the same reason {@link TableConfig.deleting} and the rest are generic.
	 *
	 * `false` suppresses the column outright, including the built-in edit / delete / pin
	 * affordances — the read-only escape hatch for a single grid under a defaults layer that
	 * configured row actions app-wide. Like every other feature switch on this config, and
	 * unlike the object-only shape this had, which left such a grid no way to opt out at all.
	 */
	rowActions?: boolean | RowActionsConfig<TRow>
	/**
	 * Column resizing. Named to match the per-column `resizing` switch — one feature, one
	 * name at both levels.
	 */
	resizing?: boolean | ResizingConfig
	/**
	 * Seed values for table state at construction (TanStack-style). Merged over the
	 * grid's computed defaults; consumer values win. Use for uncontrolled initial
	 * state, e.g. `initialState: { loading: { isPending: true } }`
	 * or a default sort.
	 *
	 * Cannot seed `editing`, `creating` or `deleting` — see
	 * {@link InitialTableState} for why. To seed create-form values use
	 * {@link TableConfig.creating}'s `defaultValues`, or a column's `creating.defaultValue`.
	 */
	initialState?: InitialTableState<TFeatures>
	/**
	 * Called whenever the table state changes (sorting, filtering, pagination, etc.).
	 * Receives the **resolved** next state — assign it to your own state to implement
	 * controlled mode.
	 *
	 * Under {@link TableConfig.draft} this fires only when the query the consumer
	 * is allowed to see actually changes: draft edits stay silent, and the state handed
	 * over carries the applied snapshot on `sorting` / `columnFilters` / `globalFilter`
	 * rather than the pending draft.
	 * @example
	 * const [tableState, setTableState] = useState<Partial<TableState<TFeatures>>>({})
	 * useDataGrid({ ..., state: tableState, onStateChange: (state) => setTableState(state) })
	 */
	onStateChange?: (state: TableState<TFeatures>) => void
}

/**
 * The table instance `createTable` returns: a real v9 `Table`, plus the two things that are ours.
 *
 * State lives in the table's atoms — `table.store.subscribe(fn)` observes the whole state,
 * `table.store.state` is the current snapshot, `table.atoms.<slice>.get()` is one slice, and
 * `table.initialState` is the state as of construction.
 *
 * An intersection rather than an `interface … extends`: v9's `Table<TFeatures, TData>` resolves
 * the registered feature set through a mapped type, so its members are not statically known and
 * an interface cannot extend it.
 */
// The v8 `declare module` blocks that made `TanStackTable` read as `any` here are all gone, so
// this alias now resolves to the real v9 `Table` and the disable that stood here has been deleted
// with the last of them.
//
// The three structural table aliases under `features/ordering/` — `ColumnOrderingTable`,
// `RowOrderingTable`, `CoreRowModelTable` — were revisited at the same time and **stay
// structural**. Their old reason (the shadowing) is gone; a different one replaced it, which
// `features/ordering/row-ordering.ts` records with the two experiments behind it: inside feature
// code `TFeatures` is unresolved, so a real `Table<TFeatures, TData>` carries none of the members
// they read, and the all-in instantiation that does carry them asserts every feature is present
// and accepts no narrow table.
export type DataTable<TFeatures extends TableFeatures, TRow extends RowData> = TanStackTable<TFeatures, TRow> & {
	/** Reactively replace the data array. */
	setData: (data: TRow[]) => void
	/** The non-TanStack config the React layer reads. Set once at construction. */
	grid: GridOptions<TRow>
}

/** Public alias. */
export type Table<TFeatures extends TableFeatures, TRow extends object> = DataTable<TFeatures, TRow>
