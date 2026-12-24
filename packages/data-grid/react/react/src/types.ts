import type { DataGridColumnDragHandleProps } from './data-grid/column-drag-handle'
import type { DataGridScroll } from './data-grid/grid-scroll'
import type { DataGridRowDragHandleProps } from './data-grid/row-drag-handle'
import type { GridContextAtom } from './grid-context'
import type { GridMenuItem, GridMenuProps } from './menu'
import type { ResolvedGridOptions } from './resolved-options'
import type {
	BetweenInputType,
	BetweenValue,
	ColumnFormMode,
	CommitResult,
	DataTable as CoreDataTable,
	DatePreset,
	DateRangePreset,
	DateValuePreset,
	ColumnPinSide,
	LoadMoreDirection,
	ResolvedOperatorDef,
	FilterItem,
	PendingCount,
	ValidationErrors,
	ValidationCheckResult,
} from '@ez-kit/data-grid-core'
import type { Row, TableFeatures } from '@tanstack/table-core'
import type {
	ButtonHTMLAttributes,
	ComponentType,
	HTMLAttributes,
	InputHTMLAttributes,
	KeyboardEventHandler,
	MouseEventHandler,
	ReactNode,
	RefAttributes,
	TdHTMLAttributes,
	ThHTMLAttributes,
	TouchEventHandler,
} from 'react'

/**
 * The feature set every component below `<DataGrid>` is typed against.
 *
 * Components receive the table through `useDataGridTable()`, which is a React context and
 * therefore not generic — so they cannot carry the caller's `TFeatures`. They pin to
 * `TableFeatures`, the widest instantiation, which is also the *fullest*: `TableFeatures`
 * declares every feature key optionally, so `TableState<TableFeatures>` resolves to all
 * 21 slices, each at its own type rather than `… | undefined` (verified by probe —
 * `keyof` it yields the 21, and `['sorting']` yields `SortingState`).
 *
 * **The cost, stated rather than engineered around:** a component read is not gated on the
 * feature being registered. `sort-menu-trigger.tsx` type-checks `state.sorting` against a
 * grid built without `rowSortingFeature` and finds `undefined` at runtime. This is the same
 * accepted cost as the runtime-only config guards one layer down (see
 * `TableConfig`'s docblock in core), and it is what keeps the package's 95 non-test files
 * non-generic.
 * The catch for it is core's development-mode `REQUIRED_FEATURE` warning and nothing else.
 */
export type GridFeatures = TableFeatures

/*
 * FEATURE GUARDS — why the render path is full of `?.` on things the types say are always there.
 *
 * {@link GridFeatures} pins components to `TableFeatures`, the widest instantiation, which is also
 * the *fullest*: it declares every feature key, so `TableState<TableFeatures>` resolves to all 21
 * slices and `Column<TableFeatures, …>` carries every feature's methods. At **runtime** none of
 * that is true — a slice is absent, and a method undefined, unless the consumer registered the
 * feature that contributes it.
 *
 * That gap is the documented cost of the pinning, and it is why `typescript-eslint`'s
 * `no-unnecessary-condition` fires on every guard on the default render path: the rule is reading
 * the widest instantiation and concluding the check cannot fail. It can, and did — a grid with no
 * sorting threw on `getCanSort`, a read-only grid threw on `state.creating.isOpen`, and a grid with
 * no infinite scroll threw on `state.infinite.isFetchingNextPage`, because `<LoadMoreFooter />`
 * mounts unconditionally.
 *
 * Each such guard therefore carries a scoped disable citing this note. They are not decoration and
 * they are not suppressing a real finding: `feature-optionality.test.tsx` builds a grid without
 * each optional feature and renders it, so deleting any one of them turns a lint error into a test
 * failure rather than into silence.
 *
 * The three features that stay mandatory — `columnVisibilityFeature`, `columnPinningFeature`,
 * `columnSizingFeature` — are structural rather than guarded: the shell lays out a column grid and
 * needs widths and pin groups to do it. That test asserts they still throw, so the boundary between
 * "structural" and "defect" is executable rather than asserted.
 *
 * **Considered and rejected: a `RuntimeGridState` type** — `TableState<GridFeatures>` with the
 * feature slices marked optional — which would make every `?.` provably necessary and remove the
 * disables entirely. It was turned down because it is a *second spelling of one concept*: the repo
 * would carry `TableState<GridFeatures>` for what the types say and `RuntimeGridState` for what is
 * actually there, and every reader would have to know which applies where. That is the defect the
 * option audits in AGENTS.md keep removing, and it is worse than a cited disable that a test
 * already holds honest.
 *
 * Reopen it if the disable count grows materially, or if a guard is ever added **without** a
 * covering case in `feature-optionality.test.tsx`. Either would break the property that makes the
 * disables acceptable — that deleting a guard fails a test rather than going quiet — and at that
 * point the type is the better answer.
 */

/**
 * The row type every component below `<DataGrid>` is typed against — the **erased** one.
 *
 * Same boundary as {@link GridFeatures}, for the same reason, and the two should be read as one
 * decision: components receive the table through `useDataGridTable()`, which is a React context
 * and therefore not generic, so they cannot carry the caller's `TRow` any more than they can
 * carry its `TFeatures`.
 *
 * Unlike `TFeatures` there is no "widest instantiation" to pin to, because v9's row types are
 * **invariant** in `TRow`: `Row<F, TRow>` holds `original: TRow` covariantly and reaches
 * `column.accessorFn: (row: TRow) => unknown` contravariantly. Verified by probe — `Row<F, User>`
 * is assignable to `Row<F, any>`, `Row<F, object>` and `Row<F, RowData>` alike, which is to say
 * to none of them; `any` in particular stopped erasing when v8 became v9, because it only erases
 * at the top level and not inside a generic instantiation. So the row type is not widened here,
 * it is *erased*, and crossing into the erased world is a cast rather than an assignment.
 *
 * `never` rather than `object` or `any` because that is already this package's spelling for the
 * same idea — `RowPropsResolver<never>`, `GridOptions<never>`, `ExpandedRowProps<never>` — and one
 * concept deserves one spelling.
 *
 * **The cost, stated rather than engineered around:** a component read is not checked against the
 * caller's row type. A component that reaches `row.original` gets `never` and must say what it
 * expects. The crossings are named and counted in `pr3-outcomes.md`; if a cast for this appears
 * anywhere other than at one of them, the boundary has been put in the wrong place.
 */
export type ErasedRow = never

/**
 * The table the React layer renders: core's `DataTable` with `grid` **replaced** by the
 * resolved React options, plus the grid context.
 *
 * `Omit` rather than an intersection, deliberately. An intersection of two objects that
 * both declare `grid` produces a type whose `grid` is the *intersection of the two bags* —
 * legal, silently satisfied by either half, and impossible for a reader to tell apart. That
 * is the §2.1 seam written into the type system instead of out of it. The four members core
 * resolved are not lost by the `Omit`: they are folded into {@link ResolvedGridOptions} under
 * its own names, and `defaultResolvedGridOptions(table.grid)` is what carries them across.
 *
 * `TFeatures` is threaded rather than pinned because this alias is `useDataGrid`'s return type
 * and therefore part of the public surface.
 */
export type DataTable<TFeatures extends TableFeatures, TRow extends object> = Omit<
	CoreDataTable<TFeatures, TRow>,
	'grid'
> & {
	/**
	 * The React layer's resolved grid options. Seeded by `prepareDataGridTable`, rewritten once
	 * per render by `useDataGrid`, read by every compound component and available to a UI kit
	 * via `useGridOptions()`.
	 */
	grid: ResolvedGridOptions
	/** ID-based scrolling on the mounted grid. */
	scroll: DataGridScroll
	/**
	 * The grid's `GridContext`, behind a subscription. Seeded by `prepareDataGridTable` so it is
	 * **always** an atom — no reader guards the property — and written by `useDataGrid` whenever
	 * the merged `context` option changes. Read it with `useGridContext()`.
	 *
	 * Parked here by Task 14 only so that it stops being declared through a
	 * `declare module '@tanstack/table-core'` block, which cannot merge onto v9's `Table` type
	 * alias.
	 */
	gridContext: GridContextAtom
}

/** Which affordances the row-actions cell offers, and therefore which props it carries. */
export const ActionsCellState = {
	/** A settled row: edit / delete. */
	Idle: 'idle',
	/** A row being edited inline: save / cancel. */
	Editing: 'editing',
	/** The creating row: save, plus cancel unless it is the pinned creating row. */
	Creating: 'creating',
} as const

export type ActionsCellState = (typeof ActionsCellState)[keyof typeof ActionsCellState]

type ActionsCellIdleProps<TRow extends object = ErasedRow> = {
	state: typeof ActionsCellState.Idle
	row: Row<GridFeatures, TRow>
	hasEditing: boolean
	hasDeleting: boolean
	deleteDisabled?: boolean
	onEdit: () => void
	onDelete: () => void
	/**
	 * The row's own actions that asked for `placement: 'inline'`, already resolved to the menu
	 * model — render each as an icon button beside Edit and Delete, in order, and a
	 * {@link GridMenuItemSlot} as its bare `component`.
	 *
	 * Empty for the overwhelming majority of grids. Their menu-placed siblings never reach a
	 * kit this way: those go through the shared `Menu` with the pin entries.
	 */
	actions: GridMenuItem[]
}

type ActionsCellEditingProps<TRow extends object = ErasedRow> = {
	state: typeof ActionsCellState.Editing
	row: Row<GridFeatures, TRow>
	onSave: () => Promise<void>
	onCancel: () => void
	/** True while the commit is in flight (`commitStatus !== 'idle'`). */
	isPending: boolean
}

type ActionsCellCreatingProps = {
	state: typeof ActionsCellState.Creating
	onSave: () => Promise<void>
	onCancel: () => void
	/** `false` on the pinned creating row, which has nothing to cancel back to. */
	canCancel: boolean
	isPending: boolean
}

/**
 * The row-actions cell, in all three states a row can be in.
 *
 * A discriminated union rather than a bag of optional flags: each mode carries exactly the
 * callbacks it can use, so a kit cannot render Save for a settled row or Delete mid-create.
 * `Editing` and `Creating` used to be two separate injectable components whose bodies were
 * the same save/cancel pair.
 */
/**
 * `TRow` is a caller-supplied parameter, not something the registry can infer: the DI map holds
 * one `ActionsCell` for grids of every row type. A kit that only ever renders one row shape
 * writes `ActionsCellProps<Invoice>` and gets a typed `row.original`; omitting it keeps the
 * unchecked default, and `any` stays mutually assignable so the registry accepts both.
 */
export type ActionsCellProps<TRow extends object = ErasedRow> =
	ActionsCellIdleProps<TRow> | ActionsCellEditingProps<TRow> | ActionsCellCreatingProps

// ── primitive component props ─────────────────────────────────────────────

/**
 * The grid's root box — the one element that holds the whole grid: toolbar, filter panel, chips,
 * table, pagination row and the action bars.
 *
 * It exists because the grid is otherwise a **list of siblings** in its parent's flow, so a parent
 * that lays its children out — `display: flex`, `grid`, a `gap` — would lay out the grid's pieces
 * instead of the grid. With a root they are one item again.
 *
 * Optional: a kit that registers nothing gets a plain `div`, and a registered one **must spread
 * every prop it receives** — `data-slot='grid-root'` above all, since that is what stylesheets
 * target. It carries no styling of its own: whatever look the box has comes from the kit or from
 * `layout.classNames.root`.
 *
 * The slot is named `Root` while the attribute reads `grid-root`, the one place the two differ.
 * A component key is read as `core.Root`, where the grid is already the subject; an attribute is
 * read in a stylesheet and in a page's DOM beside `table-wrapper` and `toolbar`, where a bare
 * `root` would name nothing in particular.
 */
export type RootProps = HTMLAttributes<HTMLDivElement>

/**
 * The grid shell's outer box — the positioning context the pin-shadow overlay is drawn against,
 * the element the shadow custom properties are written to, and the one `Header` finds with
 * `closest("[data-slot='table-wrapper']")`.
 *
 * Optional: a kit that registers nothing gets a plain `div`, which is what both kits in this
 * repo use. A kit that registers one **must spread every prop it receives** — `data-slot`,
 * `data-virtualized`, `className`, `style` (it carries the height custom properties) — because
 * the structural stylesheet targets the `data-slot`, not the element, and **must forward `ref`
 * to the element that establishes the positioning context**.
 */
export type TableWrapperProps = HTMLAttributes<HTMLDivElement> & RefAttributes<HTMLDivElement>
/**
 * The grid shell's scrollport.
 *
 * Optional, with the same spread obligation as {@link TableWrapperProps}, and one rule of its
 * own: **`ref` must land on the element that actually scrolls.** That is what the pin shadows
 * read, what infinite scroll measures, what the row virtualizer drives, and what gets stamped
 * `data-scrollport` — so a kit that nests its own scroll container puts the ref on that
 * container rather than on its outermost box.
 *
 * @example — a kit whose own scroller is nested
 * const TableScroll = forwardRef<HTMLDivElement, TableScrollProps>(function TableScroll(props, ref) {
 *   return (
 *     <KitTable>
 *       <KitTable.ScrollContainer ref={ref} {...props} />
 *     </KitTable>
 *   )
 * })
 */
export type TableScrollProps = HTMLAttributes<HTMLDivElement> & RefAttributes<HTMLDivElement>

/**
 * The header cell's first row — the box holding the label or sort affordance, and the column
 * menu beside it. Stamped `data-slot='header-main'`; the structural stylesheet lays it out as a
 * flex row and both kits style off that slot.
 *
 * Optional, and a plain `div` is the whole of what this package needs, which is why neither kit
 * in this repo registers one. It exists so that composing a header cell — swapping `filter` for
 * `filterPopover`, dropping the filter entirely — never requires hand-writing the host element
 * the stylesheet is aiming at. A kit that does register one **must spread every prop it
 * receives**, `data-slot` above all.
 *
 * No `ref`, unlike {@link TableWrapperProps} / {@link TableScrollProps}: nothing measures this box.
 */
export type HeaderMainProps = HTMLAttributes<HTMLDivElement>
/**
 * The header cell's second row — the filter control under the label, when the column has one.
 * Stamped `data-slot='header-extras'`, with the same contract and the same rationale as
 * {@link HeaderMainProps}.
 */
export type HeaderExtrasProps = HTMLAttributes<HTMLDivElement>

/**
 * The grid's body: everything between `core.Root` and the modals, composed from the members of
 * the `DataGrid` namespace.
 *
 * Optional, and the fallback is the point. A kit that registers nothing gets
 * `<DataGrid.Table/>` and nothing else — the one arrangement this package can be right about
 * without guessing, now that where a control sits is stated in JSX rather than in the config.
 * A kit that wants the familiar toolbar / table / pagination shell registers a layout for it,
 * which is what both kits in this repo do; an application restates it once on the provider.
 *
 * Precedence is `children ?? core.Layout ?? <DataGrid.Table/>`: passing children to `<DataGrid>`
 * beats a registered layout, because a grid composed by hand has already said what it wants.
 *
 * It takes no props. A layout reads whatever it needs from the table through
 * `useDataGridTable()`, the same way every other member of the namespace does.
 */
export type LayoutProps = Record<never, never>

export type TableProps = HTMLAttributes<HTMLTableElement>
/**
 * The thead adapter must forward `ref` to the rendered element: the shared layer measures the
 * header there to publish `--dg-header-height` (see `Header`), and a kit that swallows the ref
 * leaves pinned-top rows stacked under the sticky header.
 */
export type TheadProps = HTMLAttributes<HTMLTableSectionElement> & RefAttributes<HTMLTableSectionElement>
export type TbodyProps = HTMLAttributes<HTMLTableSectionElement>
/** Table footer section. Same shape as {@link TbodyProps} — no ref, nothing is measured there. */
export type TfootProps = HTMLAttributes<HTMLTableSectionElement> & RefAttributes<HTMLTableSectionElement>
/** Like {@link TheadProps}, the ref must reach the rendered row: pinned rows are measured there. */
export type TrProps = HTMLAttributes<HTMLTableRowElement> & RefAttributes<HTMLTableRowElement>
/**
 * `pinned` is the core `ColumnPinSide`, widened with `false` for the unpinned majority.
 *
 * The ref must reach the rendered cell, as on {@link TheadProps} and {@link TrProps}: a header
 * is the element a pointer drag reorders a column by, and a drag library is handed the node
 * through a ref. A kit that swallows it still renders correctly and still typechecks — the
 * affordance just never attaches.
 */
export type ThProps = ThHTMLAttributes<HTMLTableCellElement> &
	RefAttributes<HTMLTableCellElement> & {
		pinned?: ColumnPinSide | false
		/** Present when this leaf column participates in editing; supplied by HeaderCell. */
		'data-editable'?: 'true'
	}
export type TdProps = TdHTMLAttributes<HTMLTableCellElement> & { pinned?: ColumnPinSide | false }
/** The ref must reach the rendered button — a drag handle is a button a drag library holds by ref. */
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>
export type InputProps = InputHTMLAttributes<HTMLInputElement>

export type CheckboxProps = {
	value?: boolean | undefined
	indeterminate?: boolean
	disabled?: boolean
	onChange?: (checked: boolean) => void
	'aria-label'?: string
}

export type NumberInputProps = {
	value?: number | undefined
	onChange?: (value: number | undefined) => void
	onBlur?: () => void
}

/**
 * A hover hint over something already on screen. Optional-tier: a kit that registers none
 * renders `children` unchanged, so what is lost is the decoration, never the meaning — whatever
 * a tooltip explains is also on the element it wraps, as its accessible name.
 *
 * Two props and no more. `placement`, `delay` and their siblings are the kit's business and
 * would each need a closed set of their own; a generic grows under a second real consumer, not
 * ahead of the first.
 */
export type TooltipProps = {
	/** What the hint says. */
	content: ReactNode
	/**
	 * What it hangs off. Whatever a kit puts around this has to be **layout-neutral**: the slot
	 * is handed elements that already sit in a flex row, so a box between them and their parent
	 * must not introduce sizing of its own. A trigger with an `asChild` form (shadcn's) adds no
	 * element at all; one that wraps (HeroUI's, which draws a focusable box so the hint is
	 * keyboard-reachable) has to leave the row alone.
	 */
	children: ReactNode
}

export type ModalProps = {
	open: boolean
	onClose: () => void
	title?: string
	children?: ReactNode
	onSave?: () => void
	onCancel?: () => void
}

/**
 * The kit's toolbar shell. `start` / `end` are logical, not physical: the bar is a flex row, so
 * the two slots swap sides under RTL, and `left` / `right` named the wrong one half the time.
 * Column pinning keeps `left` / `right` — a viewport edge does not flip.
 */
export type ToolbarProps = {
	children?: ReactNode
	/** Leading slot — rendered first in the reading direction. */
	start?: ReactNode
	/** Trailing slot — rendered last in the reading direction. */
	end?: ReactNode
	/**
	 * The caller's class for the bar itself, passed straight through — this package authors none.
	 * A kit **merges** it with its own (`cn(…)`), so a utility can replace one the kit set: the bar
	 * ships a bottom margin for a toolbar standing free above the table, and a toolbar used as a
	 * card's header bar needs that margin gone and a padding of its own.
	 */
	className?: string | undefined
}

/**
 * Props for the UI-kit Global Filter input (search field).
 * - `value` / `onChange` are wired by the headless wrapper to the table's
 *   `state.globalFilter`. When the user types, the wrapper applies the optional
 *   debounce before committing the search. Draft mode commits into the draft immediately.
 * - `placeholder` is forwarded from `globalFiltering.placeholder`.
 * - `debounce` is informational — the wrapper has already applied debounce; the
 *   UI-kit input does not need to debounce again. Exposed so kits can show
 *   timing hints if desired; this remains the configured value in draft mode.
 * - `onKeyDown`, when present, is forwarded to the underlying `<input>` verbatim.
 */
export type GlobalFilterInputProps = {
	value: string
	onChange: (value: string) => void
	placeholder?: string
	debounce?: number
	onKeyDown?: KeyboardEventHandler<HTMLInputElement>
}

/**
 * Named members of {@link PaginationLabel}. A convenience handle — the option and the label
 * builder are typed as the string union, so `label: 'page'` is equally valid and needs no
 * import. Internal code (defaults, label builder) references the members instead of repeating
 * the literals.
 *
 * A const object rather than an `enum` on purpose: enum members are a nominal type, so code
 * holding the public union could not be compared against them
 * (`@typescript-eslint/no-unsafe-enum-comparison`).
 */
export const PaginationLabel = {
	/** `1–10 of 50` — the slice of the total on screen. Needs a total; falls back to {@link PaginationLabel.Page}. */
	Range: 'range',
	/** `Page 2 of 5`, or `Page 2` when the page count is unknown. */
	Page: 'page',
} as const

/**
 * Which of the two built-in forms the footer's label takes. The label is one axis of the
 * footer's presentation, independent of which controls render (`pagination.links` /
 * `pagination.edges`) — a numbered strip can carry the page counter and prev/next alone can
 * carry the range.
 *
 * Derived from {@link PaginationLabel} so the union and the members cannot drift apart.
 */
export type PaginationLabel = (typeof PaginationLabel)[keyof typeof PaginationLabel]

export type PaginationProps = {
	pageIndex: number
	/**
	 * Total number of pages. `undefined` when unknown — a manually paginated grid given
	 * neither `rowCount` nor `pageCount` knows only which page it is on. Already
	 * normalized: the core `UNKNOWN_PAGE_COUNT` sentinel never reaches a UI kit.
	 */
	pageCount?: number
	/** Rows per page, from the table's pagination state. Drives the "X–Y of N" range label. */
	pageSize: number
	/**
	 * Total row count across all pages. `undefined` when unknown — i.e. a manually
	 * paginated grid where the consumer supplied no `pagination.rowCount`. Never inferred
	 * from the loaded page. Use to render an "X–Y of N" label.
	 */
	rowCount?: number
	/**
	 * Render the page-number links beside prev/next. Resolved by the react layer; never
	 * undefined. A kit still drops them when `pageCount` is unknown — they cannot be
	 * enumerated without a total.
	 */
	links: boolean
	/** Render jump-to-first / jump-to-last buttons. Resolved by the react layer; never undefined. */
	edges: boolean
	/**
	 * `links` only. Pages kept either side of the current one in the page-link strip.
	 * Resolved by the react layer; never undefined. Feed it to `buildPageWindow` rather than
	 * looping over `pageCount` — see {@link https://github.com/ez-kit/ez-kit/issues/106}.
	 */
	siblings: number
	/** `links` only. Pages kept at each end of the page-link strip. Never undefined. */
	boundaries: number
	/**
	 * The footer's label, already resolved by the react layer — the shared
	 * {@link buildPaginationLabel} output, whatever a `pagination.label` renderer returned, or
	 * `undefined` when the option is `false`.
	 *
	 * Render it as given. A kit that calls `buildPaginationLabel` for itself silently ignores
	 * `pagination.label`, which is the drift this prop exists to remove: the label is content,
	 * the kit owns only where it sits and how it looks.
	 */
	label?: ReactNode
	canPreviousPage: boolean
	canNextPage: boolean
	onPreviousPage: () => void
	onNextPage: () => void
	onFirstPage: () => void
	onLastPage: () => void
	onPageChange: (pageIndex: number) => void
}

export type PageSizerProps = {
	pageSize: number
	items: number[]
	onPageSizeChange: (size: number) => void
}

export type ResizerProps = {
	onMouseDown: MouseEventHandler<HTMLDivElement>
	onTouchStart: TouchEventHandler<HTMLDivElement>
	onDoubleClick: MouseEventHandler<HTMLDivElement>
	/** True while the user is actively dragging this column border. */
	isResizing: boolean
}

/**
 * Closed set of per-row actions the grid can offer. A kit maps each id to its own
 * icon and wording — the shared layer only decides which ids are available.
 */
export const RowActionId = {
	Edit: 'edit',
	Delete: 'delete',
	PinTop: 'pin-top',
	PinBottom: 'pin-bottom',
	Unpin: 'unpin',
	MoveUp: 'move-up',
	MoveDown: 'move-down',
} as const

export type RowActionId = (typeof RowActionId)[keyof typeof RowActionId]

export type SortIndicatorProps = {
	/**
	 * The column's active direction, or {@link ColumnSortDirection.None}. Same type and same
	 * field name as `<DataGrid.HeaderCell>`'s render args, so a kit that renders both against
	 * one helper does not have to translate between them.
	 */
	sortDirection: ColumnSortDirection
	canSort: boolean
}

export type VisibilityColumnItem = {
	id: string
	label: string
	isVisible: boolean
	/**
	 * Whether the visibility toggle is offered for this column.
	 *
	 * Always `true` in the default Columns toggle, which lists nothing else. It is only
	 * `ordering.column.visibilityMenu` that puts a locked column on the list — there because it
	 * holds a place in the column order and may still be moved, with its toggle rendered
	 * disabled rather than left out, so the rows stay a single column of controls.
	 */
	canHide: boolean
	onToggle: () => void
	/**
	 * The two one-step moves along the column order, or absent when this menu does not offer the
	 * pair — which is the default, and is also what a **draggable** panel does: the grip and the
	 * arrows are the same move, so a panel offers one of them unless `visibilityMenu: 'both'` asked
	 * for the two. See {@link VisibilityMenuProps.isColumnPanel} for the question this field does
	 * *not* answer.
	 *
	 * The vocabulary is logical, the same `start` / `end` the core step uses, because the order
	 * flips under RTL. What glyph stands for each is the kit's decision: both kits here draw a
	 * vertical pair, the list running from the start of the order at the top.
	 *
	 * Present on every listed column once the pair is offered, with both flags `false` for a
	 * column the author locked — the disabled pair is what says "this one is fixed".
	 */
	ordering?: {
		canMoveStart: boolean
		canMoveEnd: boolean
		onMoveStart: () => void
		onMoveEnd: () => void
	}
}

export type VisibilityMenuProps = {
	columns: VisibilityColumnItem[]
	/**
	 * Whether this is the **column panel** rather than the plain Columns toggle — i.e. whether
	 * `ordering.column.visibilityMenu` asked for one.
	 *
	 * A kit needs it because the panel's two affordances are independent: a panel whose rows are
	 * draggable carries no `ordering` pair on its items, so `columns.some((col) => col.ordering)`
	 * answers "are the arrows offered" and **not** "is this a panel". Reading the second question
	 * off the first is what silently turned a drag-only panel back into a checkbox list, taking
	 * the drag with it — the rows' drag lives in `<DataGridVisibilityItem>`, which only a panel
	 * renders.
	 *
	 * So: branch the panel's *shape* on this, and each control on what the item carries —
	 * `col.ordering` for the move pair, and `<ColumnDragHandle />`, which self-hides, for the
	 * grip.
	 */
	isColumnPanel: boolean
}

/**
 * Direction a column is sorted in.
 *
 * Named members for internal reference; the plain string union is what callers see, so
 * `direction === 'asc'` is equally valid and needs no import.
 */
export const SortDirection = {
	/** Ascending — A→Z, 0→9, oldest→newest. */
	Asc: 'asc',
	/** Descending — Z→A, 9→0, newest→oldest. */
	Desc: 'desc',
} as const

export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection]

/**
 * How a column is sorted **right now** — the two directions plus an explicit
 * {@link ColumnSortDirection.None}, rather than `SortDirection | false`.
 *
 * A distinct set from {@link SortDirection} because it answers a distinct question:
 * `SortDirection` is a direction someone *picks* (the multi-sort builder's per-row select,
 * where "none" would mean nothing), this is a state the grid *reports*. Every public surface
 * that reports it — `<DataGrid.HeaderCell>`'s render args and the kit's `SortIndicator` —
 * uses this one type under the same field name, `sortDirection`. The `None` member rather
 * than `false` so it reads in JSX and lands in `data-sort-direction` as a word.
 */
export const ColumnSortDirection = {
	/** Ascending. Mirrors {@link SortDirection.Asc}. */
	Asc: SortDirection.Asc,
	/** Descending. Mirrors {@link SortDirection.Desc}. */
	Desc: SortDirection.Desc,
	/** The column carries no sort. */
	None: 'none',
} as const

export type ColumnSortDirection = (typeof ColumnSortDirection)[keyof typeof ColumnSortDirection]

export type SortColumnOption = {
	id: string
	label: string
}

export type SortMenuItem = {
	columnId: string
	/** The sorted column's heading when it is text, and its id when the heading is an element. */
	label: string
	direction: SortDirection
	/**
	 * Columns the user may pick for this row — already excludes columns used by other rows, and,
	 * below the first row, columns declared with `sorting: { multi: false }`.
	 */
	availableColumns: SortColumnOption[]
	onChangeColumn: (columnId: string) => void
	onChangeDirection: (direction: SortDirection) => void
	onRemove: () => void
	/**
	 * The one-step move pair along the sort's priority, or absent when the builder does not offer
	 * it — `sorting.multi.reorderable` resolved to the grip, or to `false`. The same shape as
	 * {@link VisibilityColumnItem.ordering}: `start` is the higher priority, the top of the list.
	 *
	 * Present on every entry once offered, with `canMoveStart` `false` on the first entry and
	 * `canMoveEnd` `false` on the last. A step swaps the entry with its neighbour and keeps both
	 * directions.
	 */
	ordering?: {
		canMoveStart: boolean
		canMoveEnd: boolean
		onMoveStart: () => void
		onMoveEnd: () => void
	}
}

export type SortMenuProps = {
	items: SortMenuItem[]
	canAddSort: boolean
	onAddSort: () => void
	onResetSorting: () => void
}

export type FilterPopoverProps = {
	children: ReactNode
	hasActiveFilter: boolean
}

export type FilterPanelProps = {
	/** Already-rendered list of per-column filter rows produced by `<DataGrid.FilterPanel />`. */
	children: ReactNode
	/** True when at least one column has an active filter. Kits may surface a count badge. */
	hasActiveFilter: boolean
}

export type FilterPanelChipProps = {
	/** Column header label (e.g. "Status", "Total"). */
	label: string
	/** Pre-rendered value display ("Open, Done", "100 – 500", or "Any" when no value). */
	valueDisplay: ReactNode
	/** True when the column has an active filter. Kits typically render an X clear control only when true. */
	hasValue: boolean
	/** Clear handler. Called when the user clicks the inline X. Adapter wires it to `column.setFilterValue(undefined)`. */
	onClear: () => void
	/** Popover content — the actual filter input produced by `renderFilterInput`. */
	children: ReactNode
}

/**
 * Which filter a chip in the active-filters strip stands for. Kits may style the two differently.
 *
 * Named members for internal reference; the plain string union is what callers see, so
 * `kind === 'global'` is equally valid and needs no import.
 */
export const FilterChipKind = {
	/** A per-column filter. */
	Column: 'column',
	/** The cross-column global search value. */
	Global: 'global',
} as const

export type FilterChipKind = (typeof FilterChipKind)[keyof typeof FilterChipKind]

export type FilterChipProps = {
	/** Human label for the chip — column header for `kind: 'column'`, "Search" for `kind: 'global'`. */
	label: string
	/** Pre-rendered display of the filter value (operator + value, between range, list, etc.). */
	value: ReactNode
	/** Remove this filter. Adapter wires it to `column.setFilterValue(undefined)` or `table.setGlobalFilter(undefined)`. */
	onRemove: () => void
	/** Where the filter comes from. Kits may style column vs. global chips differently. */
	kind: FilterChipKind
	/**
	 * True when this filter is part of the not-yet-applied draft under `draft` — i.e.
	 * it differs from (or is absent from) `table.store.state.applied`. Kits render this as
	 * `data-draft-filter=""` on the chip's root element.
	 */
	isDraft: boolean
}

/**
 * The kit's clear button. Singular because it clears *a* filter, and which one is the caller's
 * business: the toolbar's `<DataGrid.ClearFiltersButton />` hands it every filter in the table,
 * and a column's filter row hands it that one column. The label is what tells them apart.
 */
export type ClearFilterButtonProps = {
	/** True when there is nothing to clear; kit can render the button in a disabled state. */
	disabled: boolean
	/** Clears whatever the caller wired up — every filter, or one column's. */
	onClick: () => void
	/** Optional custom contents. When absent the kit renders its default (icon-only). */
	children?: ReactNode
	/** Accessibility label. Defaults to "Clear filters" when omitted. */
	'aria-label'?: string
}

/**
 * A filter operator as the React layer hands it to a control: core's definition with its `label`
 * settled — its own, else the grid's `messages.operators` — and its `icon` typed as what React
 * renders. The definition is the only source of `icon`; an operator without one is a control's cue
 * to show `label` instead.
 */
export type FilterOperatorOption = ResolvedOperatorDef & {
	icon?: ReactNode
}

/**
 * The control that switches a filter's operator. It sits first in the filter's row, before the
 * value control, so it shows the current operator compactly: its `icon`, else its `label`
 * clipped to the control's width — the full label staying in the accessible name and the menu.
 */
export type OperatorSelectProps = {
	operators: FilterOperatorOption[]
	currentOperatorId: string
	onChange: (operatorId: string) => void
}

export type BetweenInputProps<TConfig = Record<string, unknown>> = {
	value: BetweenValue
	onChange: (value: BetweenValue) => void
	type: BetweenInputType
	/** Render the number range as a slider. Only ever `true` when both bounds are resolved. */
	slider?: boolean | undefined
	min?: number
	max?: number
	/**
	 * The column's `cell.config` with its `filtering.config` laid over it — the kit's own settings
	 * for this column's range, which the grid hands on and never reads. Absent when the column
	 * states neither. The bounds and the slider flag stay props of their own: those the grid reads.
	 *
	 * Annotate the slot with the layer type the bundle declared in `columnConfig`.
	 */
	config?: TConfig
}

export type { DatePreset, DateRangePreset, DateValuePreset, FilterItem }

export type MultiSelectFilterProps<TConfig = Record<string, unknown>> = {
	/** The values on offer. Counts (when present) come from faceted unique values. */
	items: FilterItem[]
	/** Currently selected values. Empty array = no filter. */
	selectedValues: string[]
	/** Called with the next array of selected values. */
	onChange: (next: string[]) => void
	/**
	 * The control's accessible name — "Filter Status…". Name the control by this rather than by
	 * {@link MultiSelectFilterProps.placeholder}, which may be an author's hint.
	 */
	label?: string
	/**
	 * What the trigger shows while nothing is selected: the column's `filtering.placeholder` hint,
	 * else the same text as `label`.
	 */
	placeholder?: string
	/**
	 * `true` while `items` is not there yet — the column's list comes from a `useItems` hook that
	 * has not answered. Show a loading state rather than an empty list.
	 *
	 * Named like `FieldState.itemsLoading`, not like the hook's own `isLoading`: on a component the
	 * bare `error` already means something else, and one pair of names serves every component.
	 */
	itemsLoading?: boolean
	/** What that hook failed with, when it did. Show it rather than an empty list. */
	itemsError?: unknown
	/**
	 * The column's `cell.config` with its `filtering.config` laid over it, `items` replaced by the
	 * filter's list — the same object a `filtering.component` gets. It is where a kit reads its own
	 * per-column settings, a creatable mode say; the grid hands it on and never reads it, so what a
	 * value matches stays the operator's `filterFn`. Absent when the column states neither.
	 *
	 * Annotate the slot with the layer type the bundle declared in `columnConfig`.
	 */
	config?: TConfig
}

export type ConfirmDialogProps = {
	open: boolean
	title: string
	description: string
	onConfirm: () => void
	onCancel: () => void
}

/**
 * The modal dialog — one slot for the `creating` and `editing` forms in `mode: 'modal'`.
 *
 * A kit's implementation owns the modal chrome, the form-level error banner, the action buttons
 * and the pending state, and renders `children` — the generated form — as its body.
 *
 * It is also **the** way to put a form of one's own in the modal: register a component here, per
 * grid with `<DataGrid components={{ editing: { FormModal } }}>` or app-wide through
 * `createDataGrid`. Three depths, from least to most of one's own:
 * - **the dialog** — render `children` inside a dialog of your own;
 * - **the layout** — place the entries of `fields` in a grid, tabs or sections, and call `onSave`
 *   or `submit()`: the fields write the grid's state, so it already holds the values;
 * - **the whole form** — any form library, seeded from `initialValues`, saving through
 *   `submit(values)` and checking with `validate(values)`.
 */
export type FormModalProps = {
	/** The slot is rendered only while the form is open. */
	open: true
	/** Which form is open. */
	mode: ColumnFormMode
	/** The localised dialog title (`messages.creating.title` / `messages.editing.title`). */
	title: string
	/** Form-level error from the last failed commit, or `null`. */
	formError: string | null
	/** Field errors from the last failed commit, keyed by column id. */
	errors: ValidationErrors
	/** True while validate or onSave is in flight (`commitStatus !== 'idle'`). */
	isPending: boolean
	/**
	 * The values the form opened with — only the fields the generated form shows: the columns'
	 * `creating.defaultValue`s under `creating.defaultValues` when creating, the row's values when
	 * editing. No system column, and none opted out with `creating: false` / `editing: false`. The
	 * same object for as long as the form stays open, so it is safe to seed a form library with.
	 */
	initialValues: Readonly<Record<string, unknown>>
	/**
	 * The row being edited, as it is in `data` — every field, including ones no column shows.
	 * Read-only: nothing in it is saved unless passed to `submit`. `undefined` when creating.
	 * `unknown` because a kit is not generic over the row type; cast it to your row once.
	 */
	row: unknown
	/**
	 * Save through the grid's pipeline: the grid's `validate` (when configured), then `onSave`.
	 * Without an argument it saves what the generated fields wrote to the grid's state; with
	 * `values` it saves those, keys no column declares included.
	 *
	 * Resolves to the outcome instead of throwing on a refusal — `{ ok: true }`, or `ok: false`
	 * with a `reason`: `'rejected'` with the `errors` / `formError` the validator or a
	 * `ValidationError` from `onSave` produced, `'cancelled'`, `'busy'` or `'closed'`. A second
	 * call while a save is in flight resolves to the first one's outcome, and its `values` are
	 * ignored.
	 */
	submit: (values?: Record<string, unknown>) => Promise<CommitResult>
	/**
	 * Check external values without writing grid state. Returns valid, invalid with errors/formError,
	 * or cancelled when the form closes or validation is abandoned. An open form without a
	 * validator is valid. Unexpected validator errors reject the promise.
	 */
	validate: (values: Record<string, unknown>) => Promise<ValidationCheckResult>
	/**
	 * `submit()` for a Save button — saves the grid's state and resolves to nothing. Like
	 * `submit`, it rejects on an error the grid cannot interpret (anything but a
	 * `ValidationError` from `onSave`), after writing the generic `formError`.
	 */
	onSave: () => Promise<void>
	/** Close the form, abandoning any validation or save in flight. */
	onCancel: () => void
	/**
	 * The generated fields one by one, keyed by column id — each the field `children` renders for
	 * that column, with its label, errors and `validateOn` behaviour, writing the grid's state. An
	 * entry costs nothing until it is rendered.
	 */
	fields: Readonly<Record<string, ReactNode>>
	/** The generated form: every entry of `fields`, in column order, in its `auto-form` wrapper. */
	children: ReactNode
}

export type LoadingRowProps = {
	columnCount: number
	/** Mounted columns in visual order when column virtualization is enabled. */
	cells?: readonly {
		id: string
		props: Pick<TdProps, 'style' | 'aria-colindex' | 'pinned'> & {
			'data-column-track': 'true'
			'data-pinned'?: 'start' | 'end'
		}
	}[]
}

export type EmptyStateProps = {
	columnCount: number
}

export type NoResultsStateProps = {
	columnCount: number
}

/**
 * Props for the injectable refetch overlay. Rendered over existing rows when a
 * background refetch is in flight (`isFetching && !isPending && rows.length > 0`).
 * All visual styling (dim, spinner, backdrop) lives in the UI kit — the react package
 * only renders the structural host element with `data-slot="refetch-overlay"`.
 */
export type RefetchOverlayProps = {
	/** Number of visible leaf columns — available if the kit needs a full-width cell. */
	columnCount: number
}

/**
 * Props for the injectable infinite-scroll loader row. All visual styling lives in
 * the UI kit (`shadcn` / `heroui`); the react package only positions it inside a
 * full-width cell. The component should render:
 * - a spinner when `isFetching`
 * - a "Load more" button when `trigger` is {@link LoadMoreTrigger.Manual} and `hasNextPage` (calls `onTrigger`)
 * - a "Retry" affordance when `error` is non-null (calls `onRetry`)
 */
/**
 * Which side of the table `<DataGrid.ActiveFiltersBar>` reports itself on.
 *
 * A **component prop**, not a config option: a layout says where the strip goes by where it
 * writes `<DataGrid.ActiveFiltersBar/>`, and this only tells the stylesheet which way the
 * margin points — something document order cannot express, since both kits style on
 * `[data-slot='active-filters-bar'][data-chip-position='…']`. The `filtering.chips` option that
 * used to resolve it is gone; the strip is composed, like every other control.
 *
 * `position`, not `placement`: the values name a spot on one axis, not which container holds
 * the control.
 *
 * Named members for internal reference; the prop is typed as the plain string union, so
 * `position='below'` is equally valid and needs no import.
 */
export const FilterChipsPosition = {
	/** Between the toolbar and the table. The default. */
	Above: 'above',
	/** Under the table, before the pagination footer. */
	Below: 'below',
} as const

export type FilterChipsPosition = (typeof FilterChipsPosition)[keyof typeof FilterChipsPosition]

/**
 * What makes an infinite-scroll grid load the next page.
 *
 * Named members for internal reference; the option is typed as the plain string union, so
 * `trigger: 'manual'` is equally valid and needs no import.
 */
export const LoadMoreTrigger = {
	/** Load as soon as the edge enters view. The default. */
	Auto: 'auto',
	/** Suppress edge detection and render a "Load more" control instead. */
	Manual: 'manual',
} as const

export type LoadMoreTrigger = (typeof LoadMoreTrigger)[keyof typeof LoadMoreTrigger]

/**
 * How close to the load edge an infinite-scroll grid triggers the next page — a genuine
 * either/or, in the same shape (and for the same reason) as core's `PaginationTotals`.
 *
 * The two units address two different detection paths: `rows` is a row-index distance read by
 * the virtualized path, `px` is the `IntersectionObserver` `rootMargin` used when the body is
 * not virtualized. Only one of them is ever consulted for a given grid, so supplying both is a
 * setting that silently does nothing half the time. The `never` arms say so at the type level
 * rather than leaving it as a sentence in the docs.
 */
export type LoadMoreThreshold = { rows?: number; px?: never } | { px?: number; rows?: never }

export type LoadMoreRowProps = {
	/** Visible leaf column count — for the host `<td colSpan>`, if the kit needs it. */
	columnCount: number
	/** Load direction. v1 is always {@link LoadMoreDirection.Forward}. */
	direction: LoadMoreDirection
	/** A page request is in flight in this direction. */
	isFetching: boolean
	/**
	 * More rows can be loaded in this direction — the resolved `pagination.hasNextPage`, under
	 * the same name it has as an option. It was `hasMore`, so one flag changed its spelling on
	 * the way from the config to the kit.
	 */
	hasNextPage: boolean
	/** Last load error for this direction, or `null`. */
	error: unknown
	/** Active trigger mode. */
	trigger: LoadMoreTrigger
	/** Invoke a load (used by the manual "Load more" control). */
	onTrigger: () => void
	/** Re-invoke the failed load and clear the error. */
	onRetry: () => void
}

/**
 * Named members of {@link ActionBarVariant}. A convenience handle — the option and every
 * prop are typed as the string union, so `variant: 'inline'` is equally valid and needs no
 * import. Internal code (the panel resolver, the layout that positions the bar, kits)
 * references the members instead of repeating the literals.
 *
 * A const object rather than an `enum` on purpose: enum members are a nominal type, so code
 * holding the public union could not be compared against them
 * (`@typescript-eslint/no-unsafe-enum-comparison`).
 */
export const ActionBarVariant = {
	/** A positioned/sticky bar, typically overlaying the table area. The default. */
	Floating: 'floating',
	/** A normal block in the document flow. The presets put it between the toolbar and the table. */
	Inline: 'inline',
} as const

/**
 * Render mode of the shared action bar — the selection section and the pending-draft section
 * are one bar, so both read this single value.
 *
 * Derived from {@link ActionBarVariant} so the union and the members cannot drift apart.
 */
export type ActionBarVariant = (typeof ActionBarVariant)[keyof typeof ActionBarVariant]

/**
 * The one action bar, with a section per live concern.
 *
 * Both sections are live at once and divided by a separator — selection on the start side,
 * draft on the end side, so `Apply` (the bar's only primary) lands at the far end. The two
 * used to be independent components, each drawing a whole bar and kept apart by a gate that
 * only re-ran on a selection change; a draft edit changes no selection, so they overlapped.
 * One component with one surface is what removes that class of defect.
 */
export type ActionBarProps = {
	/**
	 * False when neither section has anything to show — the kit may animate out.
	 *
	 * Independent of the sections being present: shadcn's floating bar animates out rather
	 * than unmounting and needs the last count to render while it does, so a `selection`
	 * section with `count: 0` is normal while the bar is closing.
	 */
	open: boolean
	/**
	 * Render mode the consumer requested, resolved from `selection.bar.variant` — one value
	 * for the one bar.
	 * - `'floating'` (default) — sticky/positioned bar, may overlay content.
	 * - `'inline'` — rendered in normal document flow.
	 */
	variant: ActionBarVariant
	/** Absent when selection is off, `bar: false`, or the grid registered no selection feature. */
	selection?: ActionBarSelectionSection
	/** Absent when `draft` is off or the draft is clean. */
	draft?: ActionBarDraftSection
	/** Absent when batch is disabled or there are no pending writes. */
	batch?: ActionBarBatchSection
}

/**
 * The selection half of the bar: what is selected and what can be done to it.
 *
 * Live while a draft is pending. The selection is valid against the **applied** query — the
 * one the user is looking at — and the set only goes stale after Apply, which
 * `table.draft.apply()` already handles by clearing the selection in the same state change.
 */
export type ActionBarSelectionSection = {
	/** Executable targets, when fewer than the selected records. */
	deleteCount?: number
	/** Number of currently selected rows. */
	count: number
	selectedRows: Row<GridFeatures, ErasedRow>[]
	/**
	 * Pre-bound clear handler.
	 * If user did not provide `onClear`, this calls `table.resetRowSelection()`.
	 */
	onClear: () => void
	/**
	 * Confirmation-aware bulk delete. Absent when `deleting.bulk` is off, and the Delete
	 * control must then not be rendered.
	 */
	onDelete?: () => void
	/** True when a selected row is already being deleted. */
	deleteDisabled?: boolean
	/**
	 * Custom action entries from `selection.bar.actions`, already resolved against the current
	 * selection and namespaced. Rendered as buttons beside the built-in Delete, with the same
	 * chrome the row-actions menu gives its entries: `icon` mapped through the kit's glyph map,
	 * `destructive` in the kit's danger colour, `disabled` honoured.
	 *
	 * Absent when the bar config supplied none. An empty array is possible — the callback may
	 * return `[]` for a selection that offers nothing — and renders no buttons.
	 */
	actions?: GridMenuItem[]
	/**
	 * Markup from the `start` / `end` slots of `<DataGrid.ActionBar>`, rendered as-is around
	 * this section's controls. This is the escape hatch for content that is not an action — a
	 * bulk-target select, a counter — which `actions` deliberately cannot express.
	 *
	 * They feed the selection section rather than the bar's two ends: their documented purpose
	 * is content about the selection, and the draft section has a fixed shape.
	 */
	start?: ReactNode
	/** See {@link ActionBarSelectionSection.start}. */
	end?: ReactNode
}

/** The pending-draft half of the bar: what is unapplied, and the two ways out of it. */
export type ActionBarDraftSection = {
	/**
	 * How much is pending on each deferred axis, keyed by {@link DraftAxis}. The core
	 * {@link PendingCount} verbatim, rather than a hand-written twin that spelled the same three
	 * axes `sorting` / `filters` / `search`.
	 */
	pending: PendingCount
	/** Apply the pending draft — emits one state change for the whole query. */
	onApply: () => void
	/** Discard the pending draft and restore the applied query. */
	onReset: () => void
}

/** Pending CRUD writes and their batch actions. */
export type ActionBarBatchSection = {
	pending: number
	isApplying: boolean
	canApply: boolean
	reviewOpen: boolean
	/** Built-in review content, mounted only while expanded. */
	review?: ReactNode
	onReview: () => void
	onCloseReview: () => void
	error?: string
	onApply: () => void
	onReset: () => void
}

export type ChevronProps = {
	expanded: boolean
	onClick: () => void
}

// ── DI registry ──────────────────────────────────────────────────────────

/**
 * Flat map of every injectable component. This is the **internal** shape the DI
 * context holds and every `useGridComponents()` consumer reads. Kits do not build
 * this directly — they build the nested, feature-grouped `GridComponents` (see
 * `./contract`), which the provider flattens into this registry.
 */
export type GridComponentRegistry = {
	// layout
	/** Optional — see {@link RootProps}. Falls back to a plain `div`. */
	Root?: ComponentType<RootProps>
	/** Optional — see {@link TableWrapperProps}. Falls back to a plain `div`. */
	TableWrapper?: ComponentType<TableWrapperProps>
	/** Optional — see {@link TableScrollProps}. Falls back to a plain `div`. */
	TableScroll?: ComponentType<TableScrollProps>
	/** Optional — see {@link LayoutProps}. Falls back to `<DataGrid.Table/>` alone. */
	Layout?: ComponentType<LayoutProps>
	/** Optional — see {@link HeaderMainProps}. Falls back to a plain `div`. */
	HeaderMain?: ComponentType<HeaderMainProps>
	/** Optional — see {@link HeaderExtrasProps}. Falls back to a plain `div`. */
	HeaderExtras?: ComponentType<HeaderExtrasProps>
	Table?: ComponentType<TableProps>
	Thead?: ComponentType<TheadProps>
	Tbody?: ComponentType<TbodyProps>
	Tfoot?: ComponentType<TfootProps>
	Tr?: ComponentType<TrProps>
	Th?: ComponentType<ThProps>
	Td?: ComponentType<TdProps>
	// primitives
	Button?: ComponentType<ButtonProps>
	Input?: ComponentType<InputProps>
	Checkbox?: ComponentType<CheckboxProps>
	NumberInput?: ComponentType<NumberInputProps>
	Modal?: ComponentType<ModalProps>
	/** Optional — see {@link TooltipProps}. Falls back to rendering `children` alone. */
	Tooltip?: ComponentType<TooltipProps>
	/**
	 * Optional — the row drag handle the `__drag__` system column and a row's `dragHandle` render
	 * arg place. A kit registers its own `<DataGrid.RowDragHandle />` wearing its grip glyph; the
	 * fallback is the shared handle itself — a working, labelled button with no glyph, since this
	 * package draws none.
	 */
	RowDragHandle?: ComponentType<DataGridRowDragHandleProps>
	/**
	 * Optional — the column drag handle the built-in header cell and the `dragHandle` render arg
	 * place. The twin of {@link RowDragHandle}, with the same fallback.
	 */
	ColumnDragHandle?: ComponentType<DataGridColumnDragHandleProps>
	// composite
	Toolbar?: ComponentType<ToolbarProps>
	GlobalFilterInput?: ComponentType<GlobalFilterInputProps>
	Pagination?: ComponentType<PaginationProps>
	PageSizer?: ComponentType<PageSizerProps>
	// data-grid specific
	Resizer?: ComponentType<ResizerProps>
	SortIndicator?: ComponentType<SortIndicatorProps>
	Menu?: ComponentType<GridMenuProps>
	VisibilityMenu?: ComponentType<VisibilityMenuProps>
	SortMenu?: ComponentType<SortMenuProps>
	FilterPopover?: ComponentType<FilterPopoverProps>
	FilterPanel?: ComponentType<FilterPanelProps>
	FilterPanelChip?: ComponentType<FilterPanelChipProps>
	FilterChip?: ComponentType<FilterChipProps>
	ClearFilterButton?: ComponentType<ClearFilterButtonProps>
	ActionBar?: ComponentType<ActionBarProps>
	ConfirmDialog?: ComponentType<ConfirmDialogProps>
	OperatorSelect?: ComponentType<OperatorSelectProps>
	BetweenInput?: ComponentType<BetweenInputProps>
	MultiSelectFilter?: ComponentType<MultiSelectFilterProps>
	// fallback states
	LoadingRow?: ComponentType<LoadingRowProps>
	EmptyState?: ComponentType<EmptyStateProps>
	NoResultsState?: ComponentType<NoResultsStateProps>
	// refetch overlay (server-side refetch over existing rows)
	RefetchOverlay?: ComponentType<RefetchOverlayProps>
	// infinite scroll
	LoadMoreRow?: ComponentType<LoadMoreRowProps>
	// row actions
	ActionsCell?: ComponentType<ActionsCellProps>
	// modal dialog (creating / editing `mode: 'modal'`)
	FormModal?: ComponentType<FormModalProps>
	// expand
	Chevron?: ComponentType<ChevronProps>
}
