# @ez-kit/data-grid-react

## 0.23.0

### Minor Changes

- 5bf737f: Stage creates, edits and deletes independently with `batch: true`. Review changes across pages and submit them together through `batch.onApply`. New records use local previews and stay outside selection until the application supplies saved rows.

### Patch Changes

- Updated dependencies [5bf737f]
- Updated dependencies [ba0accf]
  - @ez-kit/data-grid-core@0.20.0

## 0.22.0

### Minor Changes

- 050a7b8: Add independent column and row virtualization. Use `virtualization={{ column: true }}` for columns, or enable both axes in the same object. Bare `virtualization` still enables rows alone. Set `row: { dynamic: true }` to measure mounted row heights. React tables expose ID-based `table.scroll` methods.

  When dragging a virtualized column with a pointer, neighboring columns move aside to preview the new order before release.

  **Breaking:** Body, Row, Header, HeaderRow, Footer and FooterRow function children now render one mounted item. Replace `({ rows }) => rows.map(…)` with `({ row }) => <DataGrid.Row row={row} />` and apply the same change to cell, header and footer iteration. Move static collection children into item callbacks. Use `<DataGrid.Cell cell={cell} />` without `row`. Table function children receive `{ table }`. The grid renders creation, pinning, loading and overlay surfaces around the items. Leaf render functions still expose their content and controls.

  For a custom row root, spread `useDataGridRow().rowProps` on the kit's row host and use `DataGrid.RowCells` for its cells. Custom kits forward the `Tfoot` ref to the section element so bottom-pinned rows sit above a sticky footer. Connected grids use the same composition API.

  [Migration guide](https://ez-kit-docs.vercel.app/docs/data-grid/layout/composition#migrate-collection-callbacks)

### Patch Changes

- Updated dependencies [050a7b8]
  - @ez-kit/data-grid-core@0.19.0

## 0.21.0

### Minor Changes

- b3d4acb: Remove table-level `filtering.fields` and the associated field types. Filter controls now resolve
  against columns. For a field that needs the grid's filter UI, define a filterable column with
  `visibility: { initialHidden: true }`. For a query-only parameter, keep its value in application
  state and combine it with the column filters when fetching data. If you restore old filter state,
  remove entries for deleted fields before passing it to the grid.

### Patch Changes

- Updated dependencies [b3d4acb]
  - @ez-kit/data-grid-core@0.18.0

## 0.20.0

### Minor Changes

- c3ec6d5: Add `debug` for TanStack Table console diagnostics and `devtoolsKey` for registering a grid with TanStack Devtools.
- e467391: BREAKING: bulk deletion requires `deleting.bulk.onDelete`. The grid no longer falls back to calling single-row `onDelete` in a sequence. `bulk: true` is no longer accepted by the base-grid type; invalid dynamic configurations report the missing executor. Confirmation and success deselection remain unchanged; rejection preserves selection.

  Provide a batch handler, or move an intentional sequential loop into `bulk.onDelete`. Applications own reconciliation of partial successes; the grid does not interpret per-row statuses. Connected `withQuery` grids may still use `bulk: true` when the source supplies `deleteMany`, because the connector installs the executor.

- 95728f9: Return explicit valid, invalid, or cancelled results from editing/creating validateValues and
  FormModalProps.validate. This breaks the previous errors-or-null check result: branch on status
  instead. Cancellation now settles promptly even when a validator ignores its signal. Schema
  validators and state-writing validate() retain their existing contracts.
- d0af886: Pass all selected row IDs to bulk deletion, including IDs from other pages. Enable `selection.keepRows` to receive available originals keyed by ID as `originalRows`. Use the callback's `rowIds` as the complete list of deletion targets.
- fc46ace: Require stable row IDs for connected edit and delete actions. Keep controlled page resets pending,
  suppress cross-scope placeholder data before projection, and allow explicit dataset scope keys.
  Coalesce pending deletion targets without cancelling independent deletes.

  Use prepareKey to separate generated cache identity from non-serializable transport arguments.
  Shape-changing native descriptors require an explicit selector, and structural projections must
  accept raw data when their selector is optional.

- e467391: Add `withQuery` at `@ez-kit/qc-react/data-grid` to connect existing grid bundles to typed TanStack Query sources. Support component and explicit-table usage, applied filters, server pagination, infinite collections, and explicitly enabled source mutations. Keep native query keys and lifecycle behavior, with non-blocking list invalidation after successful built-in mutations.

  Add an optional configuration transform to the grid's bound hook after factory, provider and instance defaults merge. The connector uses this neutral bridge to publish data and loading through the existing grid configuration; the base grid does not depend on Query. The connector requires the grid release containing this bridge.

  Keep successful persistence independent of background invalidation failures, including synchronous errors in application-provided query predicates. Continue processing the remaining cache filters and preserve awaited native mutation lifecycle callbacks and original errors.

  Accept native `infiniteQueryOptions` descriptors whose stored page parameters are unknown without weakening the typed cursor callbacks.

  Expose typed `createListSource` and `createInfiniteSource` helpers for endpoints outside a shared API convention. Allow unknown totals via `getRowCount` returning `undefined`, and wait for background refetch before correcting a restored page from cached totals.

  Expose `createGridDataSource` for adapting existing native TanStack options while preserving their keys and explicit invalidation scope.

- 4cda640: Scope connected form drafts, delete confirmations and bulk selection updates to their write owner.
  Prevent pre-dispatch deletion after cancellation and show failures from built-in delete actions
  while preserving imperative rejection. Keep disabled infinite reads from loading more pages.

  Connected grids own query notifications. Remove `notifyOnChangeProps` from grid `queryOptions`
  if previously set. Structural reads must provide compatible query options and projections, and
  a grid factory can only inherit cursor settings when it has infinite defaults.

### Patch Changes

- a214b41: Use committed options and rows for connected grid writes during concurrent rendering. Block
  bulk actions from stale controlled selection after a scope change. Dismiss delete confirmations
  without cancelling active deletes, and retain same-scope target reservations until settlement.
- bc50d51: Keep connected write actions on the visible grid's columns and callbacks during Suspense, and use
  the current visible tree rows for deletion. Hide selection actions until the controlled selection
  resets after a scope change. Guard native placeholder data before projection, preserve placeholders
  supplied by the new read, and validate every option branch and explicitly configured pagination mode.
- 9ef8578: Scope infinite loader state to the active collection, ignore stale cached totals during page correction,
  and support automatic mutations invoked from early consumer effects. Add a neutral loadMoreKey for
  base-grid loaders. Enforce safe projections in direct grid helpers and preserve complete observer
  option types for structural collection sources.
- Updated dependencies [a214b41]
- Updated dependencies [c3ec6d5]
- Updated dependencies [e467391]
- Updated dependencies [95728f9]
- Updated dependencies [d0af886]
- Updated dependencies [13fa65e]
- Updated dependencies [fc46ace]
- Updated dependencies [bc50d51]
- Updated dependencies [4cda640]
  - @ez-kit/data-grid-core@0.17.0

## 0.19.0

### Minor Changes

- 2e4eaa3: Expose resolved header editability as `canEdit` in HeaderCell render arguments and useDataGridHeaderCell, and as `data-editable="true"` on editable leaf headers. UI kits can use the typed Th attribute to style editable columns.
- 5a88fc2: Apply the configured filter debounce consistently to built-in text and single-number editors, including standard UI-kit renderers. These inputs now wait 250 ms by default outside draft mode; use `filtering.debounce: 0` for immediate commits. Global search retains its own override and otherwise inherits the table delay.

  With `draft: true`, typing updates the internal draft immediately so Apply and programmatic apply include the latest values. Enter in filter inputs or search no longer applies the query. Explicit clear/reset and operator changes cancel pending input, including same-value clears. Keyboard deletion follows typing timing. Programmatic setters, batch panel writes, discrete controls, and custom editors remain synchronous. HeroUI number filters use the control's native parsed value while preserving intermediate text; editing and creating keep their existing behavior.

- 05f0ede: Keep headers and row cells synchronized when a table is composed with static Header and Body children. Body now subscribes to column visibility and pinning, including its custom-content and virtualized branches. Visibility changes, start/end pinning and unpinning preserve row identity, focus and local cell state.

  Expose Core through the React adapter's `features`, `features/all`, `operators`, `messages/en` and `messages/ru` subpaths, with runtime and type exports. React consumers can import feature sets, default operators and dictionaries without declaring Core as a direct dependency. The all-in feature set remains isolated from the root and individual-feature entries for tree shaking.

  Make the other composition boundaries reactive as well: retained Row elements observe their visible cell list; Footer observes filtering, grouping and the row model; Pagination observes grouping; Header observes applied draft sorting and global search so select-all reflects the filtered rows. Publish data and column replacements to static descendants without changing table identity or rerendering them on unrelated host updates. Imperative `setData` also refreshes the React owner.

  Retained HeaderCell, FooterCell and Cell elements now observe their displayed state, including sorting, selection, totals and pinned offsets. CreatingRow and ExpandedRow follow column order/grouping, and HeroUI updates its designated row header. Publish configuration changes such as manual pagination totals, supplied aggregates, messages and layout without changing the table identity; equivalent option wrappers and state-handler replacements retain host render isolation.

### Patch Changes

- d323459: Keep composed cell and row render functions, row props and header facet counts reactive. Refresh row move controls after options-only updates, and reuse column move calculations and drag indices across unrelated state changes.
- 3ea0a80: Keep retained grid controls, drag registrations, confirmation targets and fallback spans reactive to their displayed models. Isolate default header/footer structure and individual filter/form fields while preserving custom callback updates.
- 47c8f82: Render loading, empty and no-results fallbacks before choosing the virtualized body. Keep the refetch overlay inside the visible virtualized table shell so its spinner stays visible while scrolling. Fix the shadcn overlay backdrop for CSS color tokens.

## 0.18.0

### Minor Changes

- f6619f9: Add the optional `@ez-kit/data-grid-react/dnd-kit` entry and share its adapter between UI kits. Preserve existing kit adapter exports and the shadcn drag registry item while keeping drag peers optional for ordinary grids.

### Patch Changes

- f6619f9: Keep feature callbacks and column constraints current after rerenders. Scope editing and creating keyboard events to their owning grid, including nested grids and portalled editors. Prevent closed creating forms from saving while preserving persistent draft rows, and share form cancellation and field validation between creating and editing.

  Publish refreshed feature handlers only after a render commits, so suspended transitions cannot replace the visible grid's callbacks.

  Preserve resolved column definitions and TanStack column instances across unrelated rerenders with a per-table structural cache, refreshing them when column definitions or structural feature settings change.

- Updated dependencies [f6619f9]
  - @ez-kit/data-grid-core@0.16.1

## 0.17.0

### Minor Changes

- dc39509: Translate the whole grid with one dictionary, and ship English and Russian ones.

  - The ready-made filter operators are labelled from `messages.operators`: `common` by id, plus `date` and `boolean` for the wordings that differ ("After", "Is"). A definition's own `label` always wins, and the group is named on the definition (`labels: 'date'`), so a cell type built from the date set reads "After" too.
  - `messages` is exported from each of `@ez-kit/data-grid-core/messages/en` and `/ru`, each the whole `GridMessages`.
  - A record inside a dictionary group (`filtering.presets`, `operators.common`) now merges entry by entry, so overriding one preset keeps the others.

  **Breaking:** `FilterOperatorDef.label` is optional and the definitions in `defaultOperators` carry none — read a ready-made operator's label with `resolveOperatorLabel(def, messages.operators)`. A translated copy of `defaultOperators` keeps working, since an explicit `label` wins; `messages.operators` replaces it.

### Patch Changes

- 53c2de3: Update the TanStack, React, UI and documentation dependencies and refresh build and test tooling. Fix vulnerable transitive dependencies where compatible patched releases are available.

  The optional data-grid drag adapters now require `@dnd-kit/react` and `@dnd-kit/dom` ^0.5.3. Update both packages when using the HeroUI `/dnd` entry or the shadcn drag registry item.

- Updated dependencies [dc39509]
- Updated dependencies [53c2de3]
  - @ez-kit/data-grid-core@0.16.0

## 0.16.0

### Minor Changes

- 7a74c6c: Cell flashing: a cell whose value changes gets a short highlight that fades out, for grids fed by polling or a socket. Register `cellFlashingFeature` and turn it on with `flashing` on the grid; a column's own `flashing` overrides it either way (`false` keeps a column such as an `updatedAt` stamp dark), and its object form sets `flashDuration` / `fadeDuration` and an `equals` for values that are fresh objects on every update. `table.flashCells({ rowIds, columnIds, status })` flashes rendered cells on demand. A flash has a status — `'default' | 'success' | 'warning' | 'error'` — that sets its colour: a column's `flashing.status(previous, next, row)` picks it for automatic flashes (a price that rose in green, one that fell in red), and `flashCells` takes one directly. A flash is not table state: it never reaches `onStateChange` or persistence, and re-renders only the cells that flash. Cells carry `data-flash="flash" | "fade"` and `data-flash-status`; both kits paint the highlight with one token per status, `--dg-flash-background` and `--dg-flash-{success,warning,error}-background`.

### Patch Changes

- Updated dependencies [7a74c6c]
  - @ez-kit/data-grid-core@0.15.0

## 0.15.0

### Minor Changes

- b744e27: A column's filter, editor and create field each take a config of their own — `filtering.config`,
  `editing.config` and `creating.config` — laid over `cell.config` key by key. Every renderer of that
  surface gets the one merged `config`: `filtering.component`, `editing.component`,
  `creating.component` and a cell type's renderers, which already received `cell.config`, and now
  also the kit's `MultiSelectFilter` and `BetweenInput`, as `config`. The filter model carries it as
  `FilterModel.config`, and a filter field's `filtering.config` works the same way.
  - The create field takes `cell.config`, then `editing.config`, then `creating.config` — the same
    inheritance as its value list. A key replaces the one beneath it whole.
  - A layer never holds a value list: `items` / `useItems` stay their own options and win over it.
    A layer that carries one anyway warns in development and the key is dropped.
  - The grid hands a layer on and reads none of it: matching stays the operator's `filterFn`.
  - `createDataGrid({ columnConfig: defineColumnConfig<{ filtering?, editing?, creating? }>() })`
    declares the layers' type, and the bundle's columns — inline and from its builders — are checked
    against it. A surface it leaves out, every surface of a bundle without it, and the bare grid stay
    unchecked. The new type parameter is last everywhere and defaults to unchecked, so existing
    `DataGridBundle<…>` annotations keep compiling; a bundle that declares `columnConfig` names it as
    the fourth type argument.
  - A renderer gets the same `config` object on every render while its column and list stay the
    same, layered or not.

  A column that sets no layer hands its renderers exactly the `config` it did before.

### Patch Changes

- Updated dependencies [b744e27]
  - @ez-kit/data-grid-core@0.14.0

## 0.14.0

### Minor Changes

- 8e3e38f: **Breaking (types only).** Inline columns are now checked against the grid's cell-type registry.
  The `DataGrid` and `useDataGrid` a `createDataGrid` bundle returns — and the prebuilt ones each kit
  exports — type `columns` with the bundle's registry, widened by the ids that grid's own `cellTypes`
  prop adds. An unknown `cell.type`, a missing required `cell.config` and a config key the type does
  not declare are compile errors where they used to render the raw value silently. The row type is
  still inferred from `data`. Runtime behaviour is unchanged, and the `DataGrid` / `useDataGrid`
  imported straight from `@ez-kit/data-grid-react` stay unchecked, since their registry arrives
  through a provider.

  Code that now fails to compile passes the grid columns of a type it does not register:
  - a type registered on one grid only — pass it through that grid's `cellTypes` and write the
    columns inline beside it, or register it in the bundle;
  - columns built with another bundle's `createColumns`, or typed `ColumnDef<Row, any>` /
    `UseDataGridConfig['columns']` — build them with this bundle's `createColumns` /
    `createColumnHelper`.

  `BoundDataGridProps`, `BoundUseDataGridConfig` and `BoundDataGrid` take the registry as a new
  trailing type parameter that defaults to accepting any `cell`, so a wrapper written as
  `BoundDataGridProps<F, Row>` keeps compiling. The bundle types need TypeScript 5.4 or later.

- 183f49e: `state.loading` and `initialState.loading` take a partial object. Name only the fields you have —
  `state={{ loading: { isPending } }}` for a list loaded once — and the rest default: the flags to
  `false`, `error` to `null`. The slice the grid holds is unchanged: the store, every selector and
  `onStateChange` still see all four fields of `LoadingState`, so nothing that reads it changes.
  - A full object behaves exactly as before, and a TanStack Query result still passes through whole
    (`state={{ loading: query }}`). The grid now keeps only `isPending`, `isFetching`, `isError` and
    `error` from it rather than storing the object as given; `LoadingState` never declared any other
    field.
  - An equal `state.loading` no longer rewrites the slice on every commit. A new object with the same
    four values keeps the previous slice, so a query result that changed only its `data` no longer
    republishes loading status.
  - In development, a `loading` object that carries keys the slice does not know and none of
    `isPending` / `isFetching` / `isError` warns. That is the shape of an SWR response passed whole:
    the partial type accepts it through its shared `error` key, and the grid would never show a
    loading state. Map `isLoading` / `isValidating` onto `isPending` / `isFetching` instead.
  - New type `ControlledTableState<TFeatures>`, exported from `@ez-kit/data-grid-react`: the type of
    the `state` option. It is `Partial<TableState<TFeatures>>` with a partial `loading`, and state
    typed as `Partial<TableState<TFeatures>>` keeps assigning to it. `InitialTableState` gains the
    same partial `loading`.

- 14a19c8: `extractState` and `useExtractedState` no longer persist the columns the config places. The system
  columns (`__drag__`, `__selection__`, `__expand__`, `__actions__`) and any column declared with
  `pinning: 'start'` / `{ side }` or `visibility: false` are left out of `columnPinning`,
  `columnOrder` and `columnVisibility`, and restoring puts them back. A grid nobody touched now
  persists `columnPinning: { start: [], end: [] }`, and a stored value no longer changes when a
  feature is switched on or off.
  - A value saved before this release, with the system columns in it, restores the same view. An id
    the grid does not have, such as `__drag__` after `ordering.row` is turned off, is ignored.
  - A system column the config only seeds (`pinning: { initialSide }`) is the user's to move, so it is
    still persisted.
  - `onStateChange`, the per-feature `onChange` callbacks, `useDataGridState` and `table.store.state`
    are unchanged: they report the table's state as it is, system columns included.
  - A controlled `state` now keeps the column rules every other write path already kept. A
    `columnPinning: { start: [], end: [] }`, a `columnVisibility` that hides `__actions__` or a
    `columnOrder` without the system columns no longer unpins, hides or reorders them. The grid
    completes the value without reporting it back through `onStateChange`, since the user changed
    nothing.
  - The columns the config pins stay on the outer edge of their side. A column the user pins to the
    end now lands inside the actions column instead of beyond it. A non-empty `columnOrder` gets the
    forced start columns back at its start, through `initialState`, `table.setColumnOrder` or a
    controlled `state`, and no longer lists the forced end columns. Because they are declared last,
    they stay after every column, including one a saved order does not mention.
  - New `table.grid.columnState` with `enforce(state)` and `strip(state)` — the grid's column rules,
    bound to its columns — and a `signature` that changes exactly when those rules do. Its type
    `ColumnStateApi` is exported from `@ez-kit/data-grid-core`.
    `ResolvedGridOptions` in `@ez-kit/data-grid-react` carries it as `columnState`.

- 6e949bf: `ordering.row.controls` chooses how a row offers a move: `'drag'` a handle in the `__drag__`
  column, `'step'` the _Move up_ / _Move down_ pair in the row's actions menu, `'both'`, or `false`
  for neither. It takes the same `boolean | ReorderMode` values as `ordering.column.header` and
  resolves them the same way, so a grid with a drag adapter can now drop the menu pair and keep
  the handle: `ordering={{ row: { controls: 'drag' } }}`.
  - **The default is `'both'`, so no grid changes.** A grid with an adapter keeps the handle and the
    menu pair, a grid without one keeps the menu pair. This differs from `ordering.column.header`,
    whose default `true` gives the grip alone, on purpose: the menu pair is a row's only way to move
    with a single click instead of a drag (WCAG 2.2, 2.5.7 Dragging Movements), while a column can
    also be moved from the column panel. `Alt+Arrow` does not replace it — it is a keyboard path,
    and the HeroUI kit's rows do not receive it.
  - `Alt+ArrowUp` / `Alt+ArrowDown` keep working under every value, `false` included. Only
    `ordering.row` itself turns them off.
  - `'step'` and `false` leave the `__drag__` column out, and rows are no longer picked up by the
    adapter. A `<DataGrid.RowDragHandle />` placed by hand under `column: false` renders nothing
    under them.
  - A mode without the menu pair takes it out of the row menu, and the overflow trigger is named for
    what is left in it. When nothing is left the menu button is not drawn, and row ordering alone no
    longer mounts the actions column.
  - `'drag'` or `'both'` written without an adapter falls back to the menu pair and warns in
    development, as the column surfaces do.
  - `ResolvedGridOptions.ordering` gains `rowControls` — the resolved `{ drag, moveControls }` and
    the authored `mode`. `useDataGrid` resolves it, against the same adapter that decides the
    `__drag__` column, so the handle column and the menu pair cannot disagree.

### Patch Changes

- Updated dependencies [183f49e]
- Updated dependencies [14a19c8]
- Updated dependencies [6e949bf]
- Updated dependencies [4769b43]
- Updated dependencies [9c89712]
  - @ez-kit/data-grid-core@0.13.0

## 0.13.0

### Minor Changes

- 1477f42: Feed a `select` / `badge` column's values from a hook. `cell.config.useItems` takes a stable hook
  returning `{ items, isLoading, error }`, which the grid calls itself — once per list, not once per
  cell, and only while a cell, filter, chip or editor on screen reads it (a mounted filter panel
  reads every list it offers) — so a backend dictionary no
  longer means rebuilding the columns on every response. The hook runs inside the grid and may read
  it (`useDataGridState` for the current filters); fetching and caching stay with the hook, usually a
  query library. It receives a parameters object, empty today, that later options extend.
  - `filtering`, `editing` and `creating` take their own `items` / `useItems`, inherited
    `creating → editing → cell` and `filtering → cell`. An override changes what is offered; labels
    always come from the base list.
  - `cell.config.getItem(row)` labels a value from the row it belongs to, before or without a list,
    and labels faceted filter values and their chips when the column has no list.
  - A kit's view receives `itemStatus` (`resolved` / `pending` / `error` / `missing`) and `item`;
    `FieldState` gains `itemsLoading`, `itemsError` and `item`; `MultiSelectFilterProps` gains
    `itemsLoading` and `itemsError`. All optional, so an external kit keeps compiling. Both kits draw a
    skeleton for a pending label and loading / error states in their selects and multi-select.
  - A hook that throws is caught per list and reads as that list's `error`, then is run again (up to
    three times with a growing delay, and whenever a control starts reading the list). The rerun cannot
    clear an error a query library keeps itself — TanStack Query rethrows a `throwOnError` or suspense
    error until a `QueryErrorResetBoundary` resets it — so the docs recommend returning `error`. A hook that
    suspends is waited for inside the grid while the list reads as loading. The grid stays up.
  - `useItemsSource(columnId, slot)` reads a column's list through the grid's own source.
  - `messages.filtering.itemsError` is the text for a list whose hook failed.
  - Development builds warn when one level sets both `items` and `useItems` (the hook wins), when a
    `useItems` reference changes between renders, and when `filtering.faceted` meets
    `filtering.manual: true` (facets then count the loaded page only).
  - `filtering.fields` take `filtering.useItems` (and a `select` cell's `config.useItems`).

  **Behaviour fixes** to the filter's counts: a `count` an item's own source states is now kept
  under `faceted` — it used to be overwritten by a count of the loaded rows — and, once anything
  counts, a value nobody counted reads `count: 0` instead of `undefined`, which the kits show and keep
  selectable. The active-filters chips now show a selected value's label rather than its raw value.

  **Types**: a column writes the new `SelectColumnConfig` / `BadgeColumnConfig` (`items` or
  `useItems`, plus `getItem`) — what `BaseCellTypes` and both kits' registries now declare as the
  `select` / `badge` column config. `SelectCellConfig` / `BadgeCellConfig` stay what a component
  receives, with `items` required as before. `defineCellType` takes an optional second type
  parameter for a column config that differs from its renderers' one.

  **Size budgets**, measured with `size-limit` (minified + brotli, dependencies ignored):
  `@ez-kit/data-grid-react` `dist/index.js` went from 34.34 kB to 37.66 kB, so its budget moves from
  35.5 kB to 43.5 kB. In `@ez-kit/data-grid-heroui` the new list states take `dist/cell-types/select.js`
  to 1.24 kB (budget 800 B → 1.45 kB), `badge.js` to 1.37 kB (940 B → 1.6 kB) and the `cell-types`
  barrel to 3.15 kB (3 kB → 3.65 kB).

- 47fe2ec: **Breaking:** the grid context is typed from a value, not from a program-wide declaration. The
  `GridContext` interface is removed. It was one type shared by every grid in the program, so two
  grids could not carry different contexts, and every key had to be optional because the interface
  could not know which grid received a value.
  - `createDataGrid` takes a new `context` option, the factory default for every grid from the
    bundle. Its type is inferred from the value and becomes the bundle's context type.
  - The bundle gets a `useGridContext` member that reads that type with every key present. Its
    `DataGrid` and `useDataGrid` take `context` as a `Partial` of it, so a grid names only the keys it
    overrides. `DataGridBundle` gets a third type parameter, `TContext`, which defaults to "no
    context", so existing annotations keep their meaning.
  - `useGridContext.withTypes<T>()` derives a typed reader for a grid without a factory of its own.
    It is an unchecked assertion and the same hook at runtime.
  - Where no factory context is bound (a kit's prebuilt `DataGrid`, a bare `useDataGrid`,
    `DataGridOptionsProvider`, the package-level `useGridContext`), the context is typed
    `Record<string, unknown>`. `GridContextRecord` and `GridContextReader` are exported.
  - **Breaking:** `createDataGrid({ defaults })` no longer accepts `context`. Move it to the factory's
    own `context` option. `DataGridOptionsProvider` still takes `context` in its `defaults`.

  The merge is unchanged: factory < `DataGridOptionsProvider` < instance, instance wins, with nested
  plain objects merged key by key. The docs used to say a named key was replaced, which was never what
  the code did.

  **A leftover `declare module` keeps compiling and silently stops typing anything.** Search for
  `interface GridContext` and migrate each one:

  ```tsx
  // before
  declare module '@ez-kit/data-grid-react' {
  	interface GridContext {
  		permissions: { canEdit: boolean }
  	}
  }

  // after, with a factory
  export const { DataGrid, useDataGrid, useGridContext } = createDataGrid({
  	components,
  	context: { permissions: { canEdit: false } },
  })

  // after, without one
  const useAppGridContext = useGridContext.withTypes<{ permissions: { canEdit: boolean } }>()
  ```

- 3ae915d: Put a form of your own in the create and edit modals. The kit's `FormModal` component is the one
  way to replace the modal, and it now receives the whole form contract beside the dialog's props:
  `mode`, `fields` (the generated fields one by one, keyed by column id), `initialValues`, `row`,
  `errors`, `submit(values?)` and `validate(values)`. Register your own per grid with
  `components={{ editing: { FormModal } }}`, or app-wide through `createDataGrid`, and either lay out
  the generated `fields` and save with `onSave`, or render any form library seeded from
  `initialValues` and save through `submit(values)`.
  - `creating.commit` and `editing.commit` take `{ values }`, which replace the form's values before
    the save, and resolve to a `CommitResult`: `{ ok: true }`, or `ok: false` with a `reason` from
    `CommitFailure` — `'rejected'` (with the `errors` / `formError` the validator or a
    `ValidationError` from `onSave` produced), `'cancelled'`, `'busy'` (the grid's own `validate()`
    was running) or `'closed'` (no form open). Only an error the grid cannot interpret still
    rejects. A second call while a save is in flight resolves to the first one's outcome and ignores
    its `values`, and `cancel()` settles a save as cancelled even when `onSave` ignores its signal.
    `editing.commitCell` resolves the same way.
  - `validate()` no longer cancels a commit in flight: it resolves `null` without running, since
    the commit validates anyway. It used to abandon a save that may already have reached the server.
  - `validateValues(values)` on both features runs the validator and writes nothing. It resolves
    `null` when valid and also when no form is open, without running.
  - The `creating` and `editing` slices carry `initialValues`, the seed `start()` wrote, which keeps
    its identity while the form is open.
  - `editing.onSave` receives `row`, the edited row as it is in `data`, beside `rowId` and `values`.
  - Validation takes any [Standard Schema](https://standardschema.dev): `validate: { schema }` accepts
    zod, valibot, arktype and the rest, and a schema may validate asynchronously. An issue without a
    path — a `refine` comparing two fields — now reaches `formError` instead of being dropped, several
    of them one per line; both kits render the banner with `white-space: pre-line`. A nested path is
    keyed by its first segment, as before.

  **Breaking:**
  - `zodResolver(schema)` is renamed `schemaResolver(schema)` and resolves asynchronously.
    `validate: { schema }` needs a schema that implements Standard Schema — zod 3.24 or later; an
    older zod fails with an error that says so. zod is no longer a peer dependency of
    `@ez-kit/data-grid-core`.
  - The slot `editing.FormShell` is renamed `editing.FormModal`, and `FormShellProps` `FormModalProps`.
    An external kit declared `satisfies FullGridComponents` fails to compile until it renames the
    key; its component renders `children` as before and may ignore the new props. The fallback to `core.Modal` when no slot was registered is removed — `ComponentGuard`
    already required the slot in `mode: 'modal'`.
  - `DataGrid.CreatingModal` and `DataGrid.EditingModal` are removed, with the named exports
    `DataGridCreatingModal` / `DataGridEditingModal` and their prop types. The grid mounts the modal
    itself, so one written in a layout rendered a second dialog beside the kit's, and its render
    function never replaced anything. Register a `FormModal` instead: the render function's
    arguments are its props, with `form` as `children`. `DataGridFormModalProps` and
    `DataGridFormModalRenderArgs` are removed too.
  - The edit form, and the `values` that reach `editing.validate` and `editing.onSave`, hold only the
    fields of the edit form: no column with `editing: false`. Read such a value from `row`.
  - `creating.commit`, `editing.commit` and `editing.commitCell` resolve to a `CommitResult` instead of
    `undefined`.

- a8ed5f1: Filter a server query by fields that are not columns. `filtering.fields` declares them in the
  column's vocabulary — `id`, `header`, `cell`, `filtering` — and every filter surface offers them
  after the filterable columns: `<DataGrid.FilterPanel />`, `<DataGrid.Filter id>`, `useFilters()`
  and the active-filters strip. A field's value lives in `columnFilters` under its `id`, so
  `filtering.onChange`, `draft` and a restored state see columns and fields in one array. Fields are
  offered only under `filtering.manual: true` (development builds warn otherwise), and a field id that
  repeats a column id — system columns included — or another field's id throws when the table is
  created.

  **Breaking** (`@ez-kit/data-grid-react`): the filter API now speaks of filter targets rather than
  columns. The renames are mechanical:

  | Before                                                                                                  | After                                                                            |
  | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
  | `useColumnFilters()`                                                                                    | `useFilters()`                                                                   |
  | `({ columns })` in `<DataGrid.FilterPanel>`                                                             | `({ filters })`                                                                  |
  | `entry.column`                                                                                          | `entry.source.kind === 'column' ? entry.source.column : …`                       |
  | `filter.columnId`                                                                                       | `filter.id`                                                                      |
  | `<DataGrid.ColumnFilter columnId='x'>`, `DataGridColumnFilter`                                          | `<DataGrid.Filter id='x'>`, `DataGridFilter`                                     |
  | `DataGridFilterPanelColumn`, `ColumnFilterModel`, `OperatorColumnFilterModel`, `PlainColumnFilterModel` | `DataGridFilterTarget`, `FilterModel`, `OperatorFilterModel`, `PlainFilterModel` |
  | `ColumnFiltersValue`, `UseColumnFiltersResult`, `DataGridColumnFilterProps`                             | `FiltersValue`, `UseFiltersResult`, `DataGridFilterProps`                        |

  The `columnFilters` state slice, `filtering.onChange` and the kit slot props (`FilterPanel`,
  `FilterPanelChip`, `FilterChip`) are unchanged.

- a8ed5f1: Give a column's filter a hint of its own. `filtering.placeholder: '10 digits'` replaces the text an
  empty filter shows, on a column and on a `filtering.fields` entry alike, and leaves the control's
  accessible name on `messages.filtering.placeholder`, so a screen reader never announces the hint as
  the field's name. A multi-select trigger is named by both the filter name and what it shows — the
  hint, or the picked values — so its visible text stays part of its name. The hint reaches the text
  input, the multi-select trigger, a cell type's filter component as `FieldState.placeholder` and a
  `filtering.component` as `props.placeholder`; the `between` range keeps its own "From" / "To". The filter model carries the resolved value as `placeholder`, so a panel
  built on `useFilters()` shows the same hint as the header.

  The default filter name now reads the column's header instead of its id: `Filter First name…` where
  it was `Filter firstName…`, with the id as the fallback for a header that is not a string.
  `messages.filtering.placeholder` receives `label` beside `columnId`; a dictionary that reads only
  `columnId` keeps working. Tests that find a filter by its old text need the header in it.

  A kit implementing `MultiSelectFilter` should name the control by the new `label` prop rather than
  by `placeholder`, which may now be an author's hint. The HeroUI kit does, and shows the hint in its
  text and number filters.

- a51c741: The filter operator moves into the filter's row. It used to sit on a row of its own under the
  input, which made every column with operators a line taller and left the columns without them
  misaligned beside it. Now it is the first control in the row, before the input, the range, the
  multi-select or the column's own component, and an operator that takes no value (`isEmpty`) shows
  its label where the input would be, so the row keeps its height.
  - **Breaking (kit slot, behaviour):** `OperatorSelect` is a button that opens a menu, not a
    select. Both kits show the current operator's icon when its definition has one, else its label, clipped
    to the button's width, and the menu
    lists every operator with the current one checked. Tests that looked for a `combobox` named
    `Filter operator` look for a button instead.
  - The button's accessible name carries the operator: the new `messages.filtering.operatorTrigger`
    gives it, `Filter operator: Contains` by default. A dictionary without it keeps the English
    default. `messages.filtering.operator` now names the menu.
  - Operators can show an icon instead of their label: `FilterOperatorDef.icon` sets one on the
    definition, which is its only source. Labels stay the default, as decided in #63.
    `DEFAULT_OPERATOR_ICONS` is a map of ready signs for the built-in ids, to copy into the `icon` of
    the definitions a grid is given.
  - `FilterModel.operators` and `OperatorSelectProps.operators` are `FilterOperatorOption[]`, the
    definition with its icon typed for React. An external kit keeps compiling.

- 0d2319a: Filter operators become bundle config, by cell type, the way `features` is. `operators: { byType,
defaultByType }` maps each cell type to the definitions its columns offer and to the one they open
  with. Set it in `createDataGrid({ operators })`, on a `DataGridOptionsProvider` or on a grid: a
  layer replaces the set of each cell type it names and keeps the others. It switches nothing on —
  `filtering.operators` still does. Both kits' prebuilt `DataGrid` passes the ready-made set, so a
  grid built from a kit root offers the same operators as before; a grid composed through
  `createDataGrid` has the operators it names and no others, and `filtering.operators: true` without
  a set warns once in development.
  - The ready-made set, `defaultOperators`, moves to a new subpath, `@ez-kit/data-grid-core/operators`,
    with `FilterOperator` and `DEFAULT_OPERATOR_ICONS`. Importing the constants no longer carries the
    comparisons, and `createTable` no longer reaches any of them.
  - **Breaking:** `FilterOperatorDef` takes a required `input: 'none' | 'single' | 'range' | 'list'`
    (`OperatorInput`), which types the value `filterFn` receives. `requiresInput` is removed — write
    `input: 'none'`. `filterFn` is never called with an empty value unless `input` is `none`.
  - **Breaking:** the grid reads an operator's behaviour from its `input`, never from its id: the
    editor, empty values in a batch write, which date presets apply, and whether the active-filter
    chip shows a value. An operator of your own with `input: 'range'` gets the range control, one
    with `input: 'list'` the multi-select.
  - **Breaking (behaviour):** switching between operators that take a different `input` now drops
    the value — `in` to `equals` used to keep the array, `contains` to `in` the string. Between two
    operators with the same `input` the value is kept, so `between` to a custom `notBetween` keeps the
    range.
  - **Breaking:** an operator's label is its definition's `label`, and nothing else.
    `messages.operators` is removed with `localizeOperators`; a translated grid passes a translated
    set — copy the definitions with new labels. The date presets' labels move from
    `messages.operators.presets` to `messages.filtering.presets`, and the preset menu's own name from
    `messages.filtering.presets` to `messages.filtering.presetMenu`.
  - **Breaking:** the table-level `filtering.operators.items` registry is removed, with
    `TableOperatorsConfig`; the table-level `filtering.operators` is a `boolean`. Replace an operator in
    the set of each cell type that should get it. A string in a column's `filtering.operators.items`
    is looked up in that column's own cell type's set only.
  - **Breaking:** `defineCellType({ operators, defaultOperator })` is removed — it was never read. A
    project cell type gets operators from `operators.byType[itsType]`.
  - **Breaking:** the main entry no longer exports `FilterOperator`, `DEFAULT_OPERATOR_ICONS`,
    `DEFAULT_OPERATORS_BY_TYPE`, `DEFAULT_OPERATOR_ID_BY_TYPE`, `TEXT_OPERATORS`, `NUMBER_OPERATORS`,
    `DATE_OPERATORS`, `BOOLEAN_OPERATORS`, `IN_OPERATORS`, `SELECT_BADGE_OPERATORS`,
    `EMPTY_OPERATORS`, `buildOperatorRegistry` or `OperatorRegistry`. Take the first two from
    `@ez-kit/data-grid-core/operators`, and the sets from `defaultOperators.byType`.
  - A filter restored with an operator its column does not offer — a link made against another set —
    still keeps every row, and now warns once per column in development. A value of the wrong shape
    for its operator (a scalar under a list operator) keeps every row too, instead of reaching the
    comparison. A set listing an id twice, a definition without a valid `input`, and a
    `defaultByType` entry its set does not have each warn once in development.
  - `isEmptyOperatorValue(input, value)` is exported from the main entry: the rule the row filter and
    the filter panel use for whether a value states anything.

- f8933f0: Reorder the entries of the multi-sort builder. An entry's place in `<DataGrid.SortMenuTrigger />` is
  its priority, and each entry now carries a pair of steps that moves it one place up or down — or,
  with a drag adapter bound, a grip it is dragged by, from the pointer or the keyboard. A step or a drop
  keeps every entry's direction and is one `sorting.onChange`. `sorting.multi.reorderable` chooses the
  affordance and defaults to `true` whenever multi-sort is on.

  The choice is spelled with a new closed set, `ReorderMode` (`'drag' | 'step' | 'both'`), which every
  reorderable surface now takes as `boolean | ReorderMode`: `true` means the grip with an adapter and
  the steps without one, `false` turns the surface's reordering off, and `'drag'` / `'both'` without an
  adapter fall back to the steps with a development warning naming the option.

  **Breaking:** the column surfaces move to the same vocabulary. `ordering.column.drag` and
  `ordering.column.moveControls` are replaced by `ordering.column.header`, the object form of
  `ordering.column.visibilityMenu` by `boolean | ReorderMode`, and `VisibilityMenuOrderingConfig` is
  removed. A combination that offered nothing is now written `false`, so the "offers neither"
  warning is gone.

  | Before                                                   | After                                    |
  | -------------------------------------------------------- | ---------------------------------------- |
  | `ordering.column.drag: false`                            | `ordering.column.header: 'step'`         |
  | `ordering.column.moveControls: true`                     | `ordering.column.header: 'both'`         |
  | `ordering.column.drag: false, moveControls: false`       | `ordering.column.header: false`          |
  | `ordering.column.visibilityMenu: { drag: false }`        | `ordering.column.visibilityMenu: 'step'` |
  | `ordering.column.visibilityMenu: { moveControls: true }` | `ordering.column.visibilityMenu: 'both'` |
  | `ordering.column.visibilityMenu: { drag: true }`         | `ordering.column.visibilityMenu: 'drag'` |
  | `ordering.column.visibilityMenu: {}`                     | `ordering.column.visibilityMenu: true`   |

  **Behaviour change:** **Add Sort** in the builder now follows `sorting.multi`. With multi-sort off —
  including `multi` left unwritten — it is unavailable once one entry exists, it stops at
  `multi.max`, and a column declared with `sorting: { multi: false }` is offered for the first entry
  only — and no step or drop moves it below the first place. A Shift-click on a header is unchanged. Write `sorting: { multi: true }` to keep building
  several entries.
  - `SortMenuItem` gains `label` and an optional `ordering` pair, the same shape as
    `VisibilityColumnItem.ordering`.
  - `<DataGrid.SortItem sortId>` (also `DataGridSortItem`) is the builder's row, with an element form
    and a render-function form handing over `itemProps` (`data-slot="sort-row"`), `handleProps` and
    `isDragging`, as `<DataGrid.VisibilityItem>` does for the column panel. `useSortItemDrag()` reads
    its drag state from the element form, and `useSortDragKeyboardGuard()` keeps keys away from the
    builder's controls during a keyboard drag.
  - `useStepFocus` (with `StepSide`) keeps keyboard focus on a list's step pair across the step it
    triggers, landing on the other button when the pressed one reaches an end; both kits' builders use
    it. `SORT_DRAGGING_SELECTOR` lets a popover tell a drag's `Escape` from its own dismissal — both
    kits' builders stay open when `Escape` cancels a keyboard drag.
  - The drag port gains a third axis, `DragAxis.Sorting`, whose drops write `sorting`. An adapter of
    your own that switches over `DragAxis` exhaustively needs a `sorting` arm, and one that lists the
    axes it accepts needs the new value.
  - New messages: `sorting.moveUp` / `moveDown` / `dragSort` and `ordering.sortPickedUp` /
    `sortMovedTo` / `sortDropped` / `sortCancelled`. A partial dictionary is unaffected; a complete
    `GridMessages` object has to add them.

- 2a1c815: Re-rendering the component that hosts `<DataGrid>` no longer re-renders every cell. The grid
  rebuilt its cell-type registry on each render, and every cell reads it, so any state change in the
  host reached the whole table. The registry now keeps its identity while the cell types are
  unchanged. With the layout passed as `children` and `columns` / `cellTypes` hoisted, a host
  re-render now reaches no cell, header cell or row.
  - `useDataGridSelector`, `useDataGridState` and `useGridContext` now run on
    `@tanstack/react-store`'s `useSelector` (a new direct dependency, the same range
    `@tanstack/react-table` already pulls in) and take an optional `{ compare }`. A selector that
    builds a fresh object or array no longer loops forever; with `compare: shallow` it re-renders
    only when one of the object's fields changes. Call sites without the argument behave as before.
  - `DataGridSelectorOptions` is exported. `shallow`, already exported, is the comparison to pass.
  - A store held in `context` by reference is a documented pattern for values that change often:
    its subscribers re-render and the host does not. See the new **State → Rendering** docs page.
  - The `useItems` source host keeps its hooks from re-running on a host re-render through element
    identity instead of `React.memo`.

- 34c93fe: **`<DataGrid.VisibilityItem>` takes a render function, for a column panel whose rows a collection
  renders.** A panel built on react-aria's `GridList` or `ListBox` cannot put a wrapper around a row,
  because the collection renders the row element itself, so the only way to make its rows draggable
  was to call `useSortableItem` directly and copy the item's internals. With a function child the
  item renders nothing and hands back `itemProps` — the drag's ref, `data-slot`, `data-column-id` and,
  while dragging, `data-column-dragging` — to spread onto the row, and `handleProps` for the grip,
  which is `null` whenever the row cannot be dragged. Which rows take part, at which index and whether
  a column is locked are still decided by the item. JSX children keep today's behaviour.

  **`useColumnDragKeyboardGuard()`** (from the package root and `@ez-kit/data-grid-react/kit`) returns
  a ref for such a collection. A keyboard drag uses the arrows and `Space`, which the collection also
  acts on: without the guard one `ArrowDown` moved a row two places, and the `Space` that drops it
  could toggle a column's visibility.

  **A locked column is no longer marked as a drag activator.** The drag library's accessibility
  plugin marked every registered item that has no grip — including a column declared
  `ordering: false` — with `role`, `tabindex`, `aria-roledescription`, `aria-describedby`,
  `aria-pressed`, `aria-grabbed` and `aria-disabled`. A locked header cell and a locked panel row
  became a `button` and a tab stop for a drag that cannot happen. Both kits' drag adapters now give a
  locked item an inert handle, so none of it reaches the page; its place in the order is unchanged.

  **The HeroUI column panel is a `GridList`.** Its rows are grid rows whose selection is the column's
  visibility, with the grip, the checkbox and the move pair inside the row, and no wrapper elements
  around it. The panel is one tab stop: the arrows move between rows and `ArrowRight` steps into a
  row's controls. The `column-visibility-item`, `column-drag-handle` and `column-visibility-move-*`
  slots are unchanged; styles written against the previous dialog-of-checkboxes markup rather than
  against those slots need updating. The plain Columns toggle stays a menu.

### Patch Changes

- Updated dependencies [1477f42]
- Updated dependencies [3ae915d]
- Updated dependencies [a8ed5f1]
- Updated dependencies [a8ed5f1]
- Updated dependencies [a51c741]
- Updated dependencies [0d2319a]
- Updated dependencies [f8933f0]
  - @ez-kit/data-grid-core@0.12.0

## 0.12.0

### Minor Changes

- 197ce6f: **A grid without `pagination` shows every row again, whatever the feature set registers — and so
  does every other feature the config leaves off.**

  Since 0.7.0 (the TanStack Table v9 migration, #246) a grid whose set registered `paginatedRowModel`
  — `allDataGridFeatures` does, and so the prebuilt `DataGrid` of both kits — rendered only its first
  page when `pagination` was absent, `false` or `{ enabled: false }`: ten rows, no pagination controls,
  and the rest unreachable. The core seeds a `pagination` slice on every grid, and upstream slices
  whatever it is handed. A seeded `initialState.pagination.pageIndex` hid the first rows as well.

  The same was true, less visibly, of a seeded `initialState.grouping` or
  `initialState.columnFilters` on a grid without `grouping` or `filtering`: upstream applied them
  through the registered row model, and the grid had no control to undo them.

  The rule is now the one the core already stated for features: **registering a feature does not
  switch it on.** A feature the config leaves off changes no row. Its state is kept rather than
  dropped, and takes effect once the feature is switched on, including on a live instance.
  `createTable` warns in development about each `initialState` slice seeded for a feature that is
  off — `pagination`, `columnFilters`, `grouping`, `sorting`, `globalFilter`, `expanded`,
  `rowPinning` — so a seed that seems to do nothing says why. Global search keeps working while
  column filters are off.

  **If your grid relied on the old behaviour**, it now needs the feature switched on: a grid that
  paged through `initialState.pagination` alone needs `pagination`, one that filtered through
  `initialState.columnFilters` alone needs `filtering`, and one that grouped through
  `initialState.grouping` alone needs `grouping`. The development warning names each case.

  Values that change, for code that reads the table directly:
  - **`table.options.manualPagination` is `true` on every grid that does not paginate client-side**
    — unpaged, infinite and server-paged alike — and `false` on one that does. Read `pagination`
    itself to tell a server-paged grid apart.
  - **`table.options.enableColumnFilters` and `manualGrouping` are written on every call**, `true` or
    `false`, rather than only when the feature is off.
  - **With `filtering` off, each column's filter function keeps every row**, and the table's
    `filteredRowModel` is a wrapper around the one in your set, which rebuilds it when column
    filtering is switched. Neither is something to read.

  Also fixed on the way: **`pinning: { row: { top: false, bottom: true } }` switches row pinning on.**
  The gate read `top ?? bottom`, and an explicit `false` on one side turned row pinning off entirely.

  `@ez-kit/data-grid-react` reads the pagination mode rather than `manualPagination` for
  accessibility: an unpaged grid writes no `aria-rowcount` and no `aria-rowindex`, and the row-count
  live region announces the full total.

### Patch Changes

- bb14a78: **The empty and no-results fallbacks are centred in the visible area of a grid that scrolls
  sideways.** Both render in a cell that spans every column, so on a grid wider than its scrollport
  the message was centred in the full width of the table and could sit partly or wholly off-screen.

  The shared layer now wraps the cell's content in a `data-slot="fallback-content"` box, and the
  structural stylesheet holds that box to the scrollport's visible width (a container query on
  `table-scroll`) and sticks it to the start edge, so the message stays centred while the grid
  scrolls. To make that hold in every kit, the stylesheet resets the padding, clipping and content
  alignment of `empty-state-cell` and `no-results-cell`; a kit that styled the fallback on those cells
  should style it inside `fallback-content` instead.

- Updated dependencies [197ce6f]
  - @ez-kit/data-grid-core@0.11.0

## 0.11.0

### Minor Changes

- 86caca6: **A filter panel can now be built on a kit's own filter component.**

  `useColumnFilters()` — and the `<DataGrid.FilterPanel>` render function, which receives the same
  thing — hands over each filterable column's **filter model** as `filter`: operators labelled from
  the grid's messages, the default and current operator, the current value, the `FilterEditor` the
  operator calls for (`text`, `number`, `date`, `boolean`, `select`, `between`, `multiSelect`, `none`,
  `custom`), the values on offer with faceted counts, the date presets, the `between` bounds, the
  debounce, and `setValue` / `nextValueForOperator`. Rebuilding that from `column.columnDef.meta` is no
  longer necessary; the grid's own header and panel controls now render from the same model.

  Beside the columns comes the panel's whole `value` — one `{ operator, value }` per column with
  operators, keyed by column id — and a `setValue` that writes it in **one** state change, so an
  Apply button fires `filtering.onChange` once rather than once per column. Empty values are dropped
  rather than stored as filters, and under `draft` the write lands in the draft.

  Additive: `FilterPanel`, `FilterPanelChip`, `ColumnFilter` and the existing render-function fields
  are unchanged. New exports: `useColumnFilters`, `FilterEditor`, and the types `ColumnFilterModel`,
  `OperatorColumnFilterModel`, `PlainColumnFilterModel`, `UseColumnFiltersResult`,
  `ColumnFiltersValue`.

- ad4ae90: **`pagination.mode: 'infinite'` shows every loaded row again, whatever the feature set registers.**

  Since 0.7.0 (the TanStack Table v9 migration, #246) an infinite grid whose set registered
  `paginatedRowModel` — `allDataGridFeatures` does — rendered only the first page of its rows:
  `onLoadMore` fired and `data` grew, but the rows were still sliced by `pageIndex` / `pageSize`, so
  loading looked broken. The only way out was a second feature set without the model.

  The mode is now config again rather than a feature-set decision. In infinite mode the table runs
  with `manualPagination: true`, so `getRowModel()` returns every accumulated row with or without
  `paginatedRowModel`, and one set serves a paged grid and an infinite one — including on a live
  instance switched from one mode to the other. A set without the model keeps working exactly as
  before, so a workaround such as a separate infinite-only set can be dropped whenever convenient.
  The development warning telling you to drop `paginatedRowModel` is gone.

  Two consequences worth knowing:
  - **`table.options.manualPagination` is now `true` in infinite mode.** Code that reads that flag as
    "the server pages this grid" should check `pagination.mode` as well.
  - **Infinite mode starts at `pageIndex` 0.** A seeded `initialState.pagination.pageIndex` is
    overridden (with a development warning), so it no longer reaches `onStateChange` or persisted
    state; the seeded `pageSize` is kept. Whatever the index later holds, it never shifts the rows
    or `aria-rowindex`.

  `@ez-kit/data-grid-react` reads the mode rather than that flag for accessibility. An infinite grid
  writes `aria-rowcount="-1"` while `hasNextPage` or `hasPreviousPage` is set and no `aria-rowcount`
  once everything has loaded; `aria-rowindex` counts from the first loaded row and is never offset by
  `pageIndex`. The row-count live region likewise stays silent while more rows can load, since the
  rows on screen are not the total, and announces the count once they all have.

- 589a883: **Breaking: the layout presets put an `inline` action bar above the table.**

  With `selection: { bar: 'inline' }`, `DefaultLayout`, `BottomBarLayout`, `FilterPanelLayout` and
  `PopoverFiltersLayout` now render the action bar between the toolbar and the table. In
  `FilterPanelLayout` it goes after the active-filters strip, directly above the table. Before, every
  preset rendered the bar last, so an inline bar sat below the pagination, away from the rows it acts
  on. The `floating` bar, which is the default, still renders last. Every kit's prebuilt `DataGrid`
  binds `DefaultLayout`, so it changes too.

  Each preset still renders exactly one bar. When a controlled `selection.bar` switches variant, the
  bar moves without losing the selection. A grid whose body is `children` or its own `core.Layout`
  is unaffected: the bar stays where that layout writes it.

  The inline bar renders nothing until a row is selected or a draft is pending, so above the table it
  now pushes the rows down when it appears. To keep it below the table, write a layout of your own with the bar last:

  ```tsx
  <DataGrid selection={{ bar: 'inline' }}>
  	<DataGrid.Toolbar />
  	<DataGrid.Table />
  	<DataGrid.Pagination />
  	<DataGrid.ActionBar />
  </DataGrid>
  ```

- 86caca6: **Breaking: the layout presets no longer mount `SortMenuTrigger` or `ClearFiltersButton`.**

  A preset now mounts a feature's control only when the grid has no other way into — or back out of —
  that feature. Search, the column-visibility toggle and "+ Add" stay. The sort builder goes, because
  sorting already has the header click, and Clear-filters goes, because every filter clears in its own
  input. `sorting: true` again means click-to-sort and nothing more.

  This restores the defaults from before 0.9.0, where `sorting.toolbar` and `filtering.toolbar` were
  opt-in. Moving placement into JSX gated every preset control on "the feature is on", which turned
  both on by accident. `DefaultLayout`, `BottomBarLayout`, `FilterPanelLayout` and
  `PopoverFiltersLayout` all change, and so does every kit's prebuilt `DataGrid`, which binds
  `DefaultLayout`.

  To keep either control, write it into a layout of your own:

  ```tsx
  <DataGrid.Toolbar
  	end={
  		<>
  			<DataGrid.ClearFiltersButton />
  			<DataGrid.SortMenuTrigger />
  			<DataGrid.VisibilityTrigger />
  		</>
  	}
  />
  ```

### Patch Changes

- Updated dependencies [ad4ae90]
  - @ez-kit/data-grid-core@0.10.0

## 0.10.0

### Minor Changes

- 0c06604: Name every control and header cell the grid renders without a visible label

  Four of the grid's own elements reached the accessibility tree anonymous, in **both** UI kits —
  axe reported `label` (critical) and `empty-table-header` on every grid that had them:
  - **Column filters.** The control carried a placeholder and nothing else, and a placeholder is not
    an accessible name: it disappears on the first keystroke.
  - **The draft creating row**, and **a cell being edited in place.** Both render a bare control,
    because the column header above it is the label a sighted user reads. `FieldState.label` is set
    only in the modal form, where a kit composite draws a visible `<label>` from it.
  - **The `__expand__` and `__actions__` system columns**, whose `<th>` holds chevrons or a menu and
    no text at all — and the `__selection__` one under `selection: { multi: false }`, where there is
    no select-all checkbox to name it.

  All four are named now. Where the grid renders the control itself it takes an `aria-label`; where
  the control is the kit's own component it gets a visually hidden `<label htmlFor>` bound by
  `FieldState.id`, which every kit component honours. The text comes from the dictionary or from the
  column's own header, never from a literal — `messages.filtering.placeholder` names a filter, and
  three new keys name the system columns: `selection.columnHeader`, `expanding.columnHeader` and
  `rowActions.columnHeader`.

  Additive, so nothing has to change. A dictionary that replaces `selection` / `expanding` /
  `rowActions` wholesale rather than per entry will want the new key; `PartialGridMessages` types any
  subset, so the usual per-entry override is unaffected.

  The shadcn kit's page-size `Select` was also unnamed (`button-name`): the text beside it is a
  `<span>`, not a `<label>`, so it named nothing. It now carries the same `aria-label` the heroui
  kit's already did.

  The heroui kit's sort and column-visibility triggers put a real `<Button>` inside a
  `Popover.Trigger`, which renders a `div[role="button"]` of its own — a button inside a button
  (`nested-interactive`, serious). The trigger is now the button, with the kit's own styling applied
  through `buttonVariants`, which is HeroUI's documented way to put a component's styles on an
  element that is not that component. The `Dropdown` form of the visibility menu is unchanged: that
  one follows react-aria's menu-trigger pattern and takes the button itself.

  The heroui kit's **loading skeleton** had the same `empty-table-header` defect one layer down, and
  it is fixed here too. `Th` marks the first visible non-system column as react-aria's row header, so
  that column's body cell is a `rowheader` in every row of the collection — the skeleton rows
  included — and the `<tr>` takes its name from it. A `<Skeleton>` contributes no text, so each
  skeleton row shipped an unnamed `rowheader` and an unnamed row, on every heroui grid that ever
  showed a loading state. Each skeleton cell now carries `messages.fallbacks.loading` as visually
  hidden text — the first use of a key that was already in the dictionary, documented as "accessible
  name of the loading state". Text rather than an `aria-label`, because `Table.Cell` does not forward
  that attribute and a cell's name is its content. The shadcn kit needs no counterpart: its table is
  plain DOM and no cell carries `rowheader`.

  `apps/docs/e2e/packages/data-grid/a11y/names.spec.ts` runs axe over four examples in both kits for
  exactly these rules, so a regression fails in a browser rather than in a screen reader.

- 94a0c4d: Tell the accessibility tree what the grid's state is

  Layer B of the #227 audit. The grid sorted, selected, expanded and paged without saying so:
  `aria-sort`, `aria-selected`, `aria-expanded`, `aria-rowcount`, `aria-rowindex`, `aria-busy` and
  live regions were absent from **both** kits, which made it a hole in the shared react layer rather than a shadcn gap. A screen
  reader was told a paginated or virtualized grid holds exactly the rows in the DOM, a sort or a
  selection changed nothing it could hear, and a tree row's open state was carried by the chevron's
  label alone.

  All of it is written by `@ez-kit/data-grid-react`, for the reason `aria-label` on the table is:
  a reader's account of a sort or a row total is a property of the grid, not of how one kit draws it.
  Both kits gained the lot at once, and so does any kit built on the contract.
  - **`aria-sort`** on a header cell that can sort. An unsortable column gets no attribute rather
    than `'none'`, which means "sortable, not sorted" and would otherwise announce every grid as
    sortable.
  - **`aria-selected`** on a row that can be selected, gated on `enableRowSelection` so a grid with
    no selection stays quiet. **`aria-multiselectable`** on the table — only where the package owns
    `role="grid"`, since it is not an allowed attribute on `role="table"` and a React Aria kit
    answers for its own collection.
  - **`aria-expanded`** on a row that can expand — a tree parent, or a row with a sub-content
    panel. It belongs on the row rather than on the chevron: a reader arriving at the row is told it
    can be opened before finding the control that opens it, and a kit that draws no chevron still
    announces the state. The chevron keeps its own label, which is not redundant — the button says
    what activating it _does_, the row says what it currently _is_. A row that never opens gets no
    attribute rather than `false`, for the reason `aria-sort` is not written as `'none'`.
  - **`aria-rowcount` / `aria-rowindex`**, and only when the DOM holds less than the whole row set:
    ARIA is explicit that a complete table needs neither. A manual grid given neither `rowCount` nor
    `pageCount` reports `-1`, ARIA's own sentinel, rather than a number invented from the page.
  - **`aria-busy`** while pending or refetching. This costs `DataGridTable` a subscription it did not
    have, so a refetch now re-renders the table element twice per request — the attribute belongs on
    the table and nothing below it can put it there.
  - **One live region**: a polite `role="status"` reporting how many rows the current query matches,
    from the new `messages.grid.rowCount` key. Deliberately the only announcement — a region that
    narrated sorting and pagination as well would talk over the control still being operated.

  The heroui kit needed one addition of its own, and it is not a workaround for a mistake here:
  React Aria builds its DOM props with `filterDOMProps`, which keeps only `aria-label`,
  `aria-labelledby`, `aria-describedby` and `aria-details` of the aria family, so every attribute
  above was discarded before the element existed. A `ref` is no way round it either — `Column` and
  `Row` are collection elements, rendered once to build the collection and again as DOM, and a ref
  handed to one never reaches the node (measured: the table's does, theirs do not). The values now
  travel as `data-aria-*`, which React Aria forwards, and one `MutationObserver` on the `<table>`
  copies them onto the real attributes.

  The new message key is additive; `PartialGridMessages` types any subset, so an existing dictionary
  keeps working, and a dictionary that replaces `grid` wholesale will want it.
  `aria-state.test.tsx` covers what the shared layer writes, and
  `apps/docs/e2e/packages/data-grid/a11y/state-semantics.spec.ts` covers what survives each kit —
  which axe cannot, since it checks that an attribute is _allowed_, never that it is _there_. A new
  `accessibility.mdx` documents the lot.

- 0e3f40c: Fill the grid's width with the columns that name no width, resizable or not

  A column's width now says one of two things. A starting width — `width: 60` or
  `width: { default: 60 }` — is the width the column renders at, exactly. A column that names none
  fills the grid's free width, sharing it equally with the other filling columns, from its `min` (or
  150px without one) up to its `max`:

  ```ts
  { accessorKey: 'id', width: 60 }              // exactly 60
  { accessorKey: 'name', width: { min: 120 } } // fills, never narrower than 120
  { accessorKey: 'email' }                       // fills
  ```

  Before, a starting width was a floor that every centre column grew past, and turning `resizing`
  on fixed every column instead, leaving the right of the grid empty. Now:
  - Filling works the same with `resizing` on or off. Pinned and system columns and columns with
    `resizing: false` keep their width exactly.
  - A drag fixes every column at the width it renders at, so it moves the one column being dragged
    and no neighbour. A double-click on a border hands that column back — to the width it names, or
    to filling when it names none. A press on the handle that never drags changes nothing.
  - A drag starts from the width the column renders at. Under a controlled `columnSizing` the first
    drag of a filling column still starts from 150px, because the measured width reaches the table
    only on the next render.
  - `width: 10` now means 10px: a starting width below TanStack's 20px default `minSize` lowers the
    minimum to match, unless `min` is written.

  **Migration.** A grid whose columns all name a width no longer stretches to its container. Take
  `default` off the column that should absorb the free width — keeping the old value as its `min`
  if it should not get narrower — and it fills again.

- e859429: Render group rows, column aggregates and a footer grand total.

  The `__group__` column's cell carries a group's label, how many rows it holds and its chevron. It
  is **composed, not a new contract slot** — `core.Td`, the existing `expanding.Chevron` and text —
  so `FEATURE_COMPONENTS` and `FEATURE_OPTIONAL_COMPONENTS` are unchanged and a kit styles it
  through `data-slot='group-cell'` + `data-system-column='group'`. A group row is stamped
  `data-group-row='true'` and announces `aria-expanded`; its nesting shows through the `data-depth`
  the indentation rules already read.

  A column with an `aggregation` renders its subtotal on each group row, through
  `aggregation.component` when one is supplied and otherwise through the column's **existing**
  cell-type view — so a `number` column's subtotal is formatted the way its values are. The cell is
  marked `data-aggregated-cell='true'`.

  **A footer cell now falls back to the column's grand total.** A column that wrote `aggregation`
  and no `footer` renders `column.getAggregationValue()` there, which needs no grouping at all:
  `rowAggregationFeature` alone is enough. A column's own `footer` still wins, so no existing
  grid's footer changes.

  A group row is not a record, so it offers no row actions, and row-move controls are refused
  outright while a grouping is applied — the same rule that already refuses them under a sort, and
  for the same reason: the order is computed, so a manual move would spring back.

  Two controls ship with it. The column menu gains a **Grouping** section — `Group by this column`,
  gated on `column.getCanGroup()`, so it is absent on a column that wrote `grouping: false` and on a
  grid that does not group. And `<DataGrid.GroupByBar />` (also exported as `DataGridGroupByBar`)
  renders one chip per active level, outermost first, each with a menu that moves the level in or
  out of the nesting or drops it; it renders `null` when nothing is grouped. Mounted by
  composition, never by an option: `<DataGrid.Toolbar start={<DataGrid.GroupByBar />} />`.

  Note that **dropping a level is the bar's job, not the column menu's**: `groupedColumnMode:
'remove'` takes a grouped column out of the list, so it has no header cell to hang a menu on.

  Both kits gained `GridMenuIcon.Group` / `.Ungroup` glyphs, and each styles the seven new slots —
  `group-cell`, `group-label`, `group-count`, `group-by-bar`, `group-by-bar-label`, `group-by-chip`
  and `group-by-chip-label`. `renderGrid` in the package's test
  utilities is now generic over the row type.

  The grid's body, header and table now re-derive on the `grouping` slice. Without that a grouping
  applied **after** the first render moved the state without re-rendering either — the group-by bar
  updated while the table stayed flat and kept showing the grouped column.

- 07111b7: Aggregates the server computed, rendered rather than recomputed.

  `aggregation: { manual: true, totals: { revenue: 232000 } }` supplies a grand total per column id.
  A column needs no `aggregation` of its own for one to render, so a grid whose numbers all come from
  the server registers neither `rowAggregationFeature` nor `aggregationFns` — and `manual` is what
  stops the footer quietly totalling the rows the client happens to hold, which under
  `filtering.manual` or `pagination.manual` is one page shown as if it were the dataset.

  Server grouping is `groupedRowModel: createManualGroupedRowModel()` plus `grouping.getSubRows` for a
  tree, or the model's `isGroupRow` / `getLevel` adapters for a flat response. Group subtotals need no
  option at all: they are ordinary fields on the group row the server sent.

  `grouping.manual` is gone. It set upstream's `manualGrouping`, which hands back the ungrouped row
  model — and since group-row behaviour keys on `row.groupingColumnId`, which only a grouped model
  sets, it rendered an empty `__group__` column and dropped the grouped column from the list.

- 7d999e6: Narrate a keyboard drag from the message catalogue instead of letting the drag library do it in English

  The drag was already being announced, badly, and nobody asked for it. `@dnd-kit/dom`'s accessibility
  plugin is in the default preset and neither kit opted out, so both have been writing a
  `role="status" aria-live="polite"` region into `document.body` all along — with sentences built from
  the only thing its callbacks receive, a record id: _"Picked up draggable item 7."_ A user reordering a
  column heard the column's internal id, and heard it in English whatever the app's locale. So this is
  not new output; it is taking ownership of output that was already there.

  The sentences now come from `messages.ordering`, the group whose docblock had reserved itself for
  exactly this. `draggable` is what a screen reader calls a handle in place of its role, `instructions`
  is how to drive one from the keyboard, and eight keys — `rowPickedUp` / `rowMovedTo` / `rowDropped` /
  `rowCancelled` and their `column*` counterparts — are the announcements. Each is a **whole sentence
  from a named context**, never a stem the grid completes: word order differs between languages, and
  "row 3" is itself a phrase, which is why the row and column forms are separate keys rather than one key
  taking a name assembled above the catalogue.

  They name what a user can follow. A column by its header text, or by its column id when the header is
  a React element — stated rather than silently flattened, because turning arbitrary JSX into a string
  means rendering it out of tree. A row by its place among the rows the body is rendering. Both count
  from one, since the number is read aloud.

  **A move is announced as the position you settle on.** The library coalesces its move announcements —
  each arrow press records the latest sentence and the region is written once the keys go quiet for a
  moment — so four quick taps of `ArrowDown` read as the fourth position rather than as all four. The
  callback fires every time; the region does not. That is the right output rather than a gap, since a
  region narrating each intermediate step of a key repeat would cut every sentence off with the next.
  The pick-up, the drop and the cancellation are not coalesced.

  **Announcements are the keyboard path's.** A pointer drag is already visible to whoever is making it,
  and narrating every move of a mouse would talk over the gesture. A callback returning nothing is how
  the grid says so.

  The grid builds the sentences and the port carries them: `DndProviderProps` gains an optional
  `announcements` bag, typed in the port's own event vocabulary, and each kit hands it to whatever its
  library announces through. **Optional, and an existing custom adapter that ignores it still compiles
  and still commits exactly what it did** — the cost of not forwarding it is paid in silence. A kit's
  adapter learns nothing about tables, which is the whole reason the seam is in the port: resolving an id
  to a heading or a position needs the table and the dictionary, and an adapter has neither.

  Three things to know before upgrading.

  **`ordering.instructions` is read once, at mount, and does not follow a later language change.** The
  library builds that node from the string it was handed at construction and never rewrites it, so an app
  that switches locale without a reload re-translates the handle's name and all eight announcements and
  leaves the keyboard instructions in the language the page started in; remounting the grid picks the new
  sentence up. **Localization** says so where the group is listed.

  **The HeroUI kit does not get `aria-roledescription` on its handles.** React Aria's button forwards an
  allow-list of ARIA attributes and that one is not on it, so there a reader says the library's English
  `draggable` rather than the dictionary's value; the shadcn kit's does carry it. Forcing it would mean an
  imperative `ref` write in a slot every button in that kit renders, which is out of proportion to one
  attribute. Both halves are pinned by tests rather than asserted here, and the difference is in
  **Kit parity**.

  **The shadcn registry's drag item declares `@dnd-kit/dom` beside `@dnd-kit/react`.** The plugin
  classes live only there — `@dnd-kit/react` re-exports the manager and the sensors and nothing else —
  and pnpm's isolated layout cannot resolve a transitive dependency a package has not declared, so it
  is named rather than inherited. It downloads nothing new, being already in every tree that has
  `@dnd-kit/react`. The plain grid item carries neither name, and on the npm path both stay
  **optional** peers.

  The new keys are additive and `PartialGridMessages` types any subset, so an existing dictionary keeps
  working; one that replaces `ordering` wholesale rather than per entry will want them. The grid's own
  `grid.rowCount` region is untouched and remains the only thing the grid announces about its contents —
  the drag's region is a sibling of it, created per grid, so several grids on a page never announce each
  other's drags.

  **A real screen reader was not run.** What is verified, in both kits, is that the right sentence
  reaches a correctly shaped live region at the right moment. Whether it reads well through NVDA or
  VoiceOver is untested, and the **Drag and drop** page says so rather than implying a check that did not
  happen.

- df96bef: A completed drop names the item it landed on by **id**. `DndDropEvent` carries `targetId: string`
  where it carried `targetIndex: number`, and nothing on the drag port is a position any more.

  An index is only meaningful while the list it counts in holds still, and a virtualized body's does
  not. There the index space is the rendered window, and a drag's own auto-scroll changes it mid-gesture
  — rows unmount, rows mount, and every survivor is renumbered — so the same number denotes a different
  row from one frame to the next. Instrumented on a 10 000-row grid, dragging one row far down with the
  library's auto-scroll: across three runs the index the drop carried was 3–4 higher than the row the
  pointer was actually over, because the library's space had grown by however many rows had scrolled
  past, and the grid committed a row three or four places beyond the one released on. The id was right
  in all three runs, and the drift is unbounded in the length of the scroll rather than off by a fixed
  amount.

  The grid therefore resolves nothing: both ends of a drop go straight to `dropRow` / `dropColumn`,
  which take ids and resolve them against the table's own model. The rendered-row list a row registers
  its index in now has exactly one reader, the registration side, so there is no second reader for it to
  fall out of step with. The step that stood between a drop and those calls — turning the landing
  index back into the row at that place — is gone with the index it served.

  The id cannot simply be read off the drag library at release, and an adapter is where that is dealt
  with. A sortable displaces its neighbours optimistically while the drag is in flight, and
  `@dnd-kit/dom`'s `OptimisticSortingPlugin` finishes every displacement by setting the operation's drop
  target to the **source** — so after anything has moved, the library reports the dragged item as its own
  target. Each kit's adapter instead remembers the last target the pointer was over that the grid
  allowed, which it already computes on every frame to answer `canDrop`, and reports that.

  "Did the item move at all" is answered by an id too. An adapter records the source's **neighbour** when
  the drag starts — the item before it, or the item after it when the source is first, plus which of the
  two it is — and compares that with the neighbour it has at release: same neighbour, no move, no commit.
  This replaced comparing the sortable's current index with its index at pickup, which was unsound for
  the same reason the landing index was. Those two numbers are measured against different lists once a
  window has scrolled: one is frozen at drag start, while React rewrites the other from the current
  window on every frame, with no guard for a drag in flight. It silently refused real drops — dragging
  the first visible row far down, or the last one far up, lands it back at the position it started from
  while the row has moved hundreds of places. The neighbour's id does not coincide that way.

  Writing an adapter against this is less work than against the old contract, not more: the drag library
  hands over the ids, where a landing index had to be derived and then matched against a list the
  adapter could not see. Nothing released carried the index form; the port and both kits' adapters are
  unreleased, so no consumer has an adapter to update.

- 48c0028: With a drag adapter bound, the built-in header cell places a column drag handle before the label

  The header now behaves the way the column panel already did. With column ordering on and an adapter
  bound through `createDataGrid({ dnd })`, every movable header carries a grip, and the column menu
  drops **Move left** / **Move right** — the same move one step at a time, beside a drag that is
  keyboard-operable too. `Alt+Arrow` is unaffected. A header composed with `<DataGrid.HeaderCell>`
  still places its grip itself, through `dragHandle` or `<ColumnDragHandle />`.
  - **`ordering.column.drag`** — headers drag. Default: whether an adapter is bound. `false` keeps the
    headers still, with the menu's move pair back, in a grid whose rows or panel drag.
  - **`ordering.column.moveControls`** — the column menu carries the move pair. Default: `true` exactly
    when the header drag resolves off. `true` offers both.
  - **`core.ColumnDragHandle`** is a new optional component slot, the twin of `core.RowDragHandle`:
    what the built-in header cell and the `dragHandle` render arg place. Both kits register their own,
    so the grip wears the kit's glyph; a kit that registers none gets the shared, glyph-less handle.
    Additive — an external kit that wrote `satisfies FullGridComponents` keeps compiling.

  **Migrating:** a grid with an adapter bound and column ordering on that composed a header cell only
  to place a grip can drop the composition. One that relied on the menu's move pair writes
  `ordering: { column: { moveControls: true } }`.

- ede6b9c: Column drag and drop — a column moves by its header handle.

  The column axis' twin of row dragging, over the same `columnOrder` the column menu and `Alt+Arrow`
  already write. A leaf header cell registers itself with the adapter bound through
  `createDataGrid({ dnd })`, and the grid commits a drop through the core drop helper — one gesture,
  one change, with the neighbours parting by transform and nothing written until release.

  The handle is reachable two ways, and both are the same handle on the same column. Ready-made from
  the header cell's render arguments, beside `sortTrigger`, `menu` and `resizer`:

  ```tsx
  <DataGrid.HeaderCell header={header}>
  	{({ dragHandle, sortTrigger, menu }) => (
  		<DataGrid.HeaderMain>
  			{dragHandle}
  			{sortTrigger}
  			{menu}
  		</DataGrid.HeaderMain>
  	)}
  </DataGrid.HeaderCell>
  ```

  or as a component inside a header cell body that reads `useDataGridHeaderCell()`, which is how a
  kit's own grip-wearing version is placed — `<ColumnDragHandle />` from `@ez-kit/data-grid-heroui`.
  It takes no `columnId`, unlike the row's handle: a header cell's body renders inside the cell that
  publishes the drag, so there is nothing to look up.

  The dragged header carries `data-column-dragging`, matching `data-row-dragging` and the
  `data-column-*` namespace `data-column-id` already established.

  A column that cannot be dragged — no adapter bound, column ordering off, a system column, an
  `ordering: false` column, or a header that is not a leaf — renders no handle at all rather than one
  that does nothing. A grid with no adapter renders exactly the DOM it did before. The resize handle
  is untouched: a drag starts from the drag handle element and nothing else.

  Boundaries are enforced where the one-step affordances enforce them, and now **before** the step
  rather than after it. A leaf dragged at a column in another header group, across a pin band, or onto
  a locked column does not move there: it travels as far as its own group allows and lands at that
  edge, which is also what the user watched happen. The commit path's own guards stay where they were.

  That is what the port's new `DndProviderProps.canDrop` is for, and it applies to **both** axes. An
  adapter is handed the same question the commit asks, early enough to decline the hover — with
  `@dnd-kit/react` that is `event.preventDefault()` in `onDragOver`, which the library documents by
  construction: its `setDropTarget` returns `defaultPrevented`.

  It is not a nicety. Refusing only at release left the drag library's own indices permuted with
  nothing to put them back — a refusal writes no state, so no re-render restores them — which left the
  header visibly reordered and made the **next** drag on that axis commit nothing. Measured in
  `@dnd-kit/dom@0.1.21`, whose restore path runs only for a _cancelled_ operation, and a refused drop
  is not a cancelled one. The port's docblock states this, so a kit writing its own adapter knows that
  ignoring `canDrop` is incorrect rather than merely less helpful.

  **Two more fixes ride along, both required for this surface to work at all.**

  The kits' `Th` now forwards its ref. `ThProps` has declared it since the drag port landed, for
  exactly this reason — a drag library is handed the element it moves through a ref — and both kits
  were plain function components, which silently drop `ref` on React 18. `useColumnDrag()` is exported
  beside `useRowDrag()` for a kit or an application writing a handle of its own.

  The drag adapters now partition the sortable's `group` instead of letting every sortable in a grid
  share one index space. Without that a grid with both rows and columns draggable would have had
  **both** axes stop working: the drag library's optimistic sorting requires each group's indices to be
  contiguous, and two interleaved axes are not. The key is `<axis>:<surface>` — the surface half, and
  the measurement behind it, arrive with the column panel in this same release. This is a prerequisite
  rather than a refinement, and it is not the composite group key an earlier design considered and
  dropped: it carries two closed sets of literals and nothing about a column's data.

  For the shadcn registry, the vendored `components/ui/table.tsx` gains a `forwardRef` on
  `TableHead`, alongside the two the file already carries on `TableHeader` and `TableRow` and for the
  same class of reason. It reaches consumers through `npx shadcn add`, so it is named here rather than
  left to a diff.

- 14ba3d6: Column panel drag and drop — a column moves by dragging it in the Columns panel.

  The third drag surface, and the second one on the column axis. `ordering.column.visibilityMenu`
  already turns the Columns toggle into a panel that lists **every** column and offers the one-step
  move pair; with an adapter bound through `createDataGrid({ dnd })`, each row of that panel is now
  draggable instead, and the kits' panels render it with no work at the call site:

  ```tsx
  <DataGrid.Toolbar end={<DataGrid.VisibilityTrigger />} />
  ```

  **The arrows step aside for the drag, and `visibilityMenu` grew the two switches that say so.** It
  now takes `boolean | { drag?: boolean; moveControls?: boolean }`, where `true` means the grip when
  an adapter is bound and the arrows when none is — one affordance, never both. The pair moves a
  column by the same rules as the drag, over the same state, with the same refusals, and the drag is
  operable from the keyboard too, so a panel offering both offers the same move twice. Write
  `{ moveControls: true }` for both, or `{ drag: false }` for the arrows alone in a grid whose rows
  and headers still drag.

  The **wide list** is not one of the switches: it follows from asking for an ordering panel at all,
  since a list that skipped a column could not be read as the order, so it is on under either
  affordance. Two combinations the grid cannot honour now warn in development instead of going quiet
  — `{ drag: true }` with no adapter falls back to the arrows, and `{ moveControls: false }` with no
  adapter leaves a panel that reads as the order and offers no way to change it.

  **This is the only surface where that choice is an option at all, and the asymmetry is the point.**
  A row drags iff a call site rendered `<RowDragHandle />` and a header iff it placed `dragHandle`, so
  for those two the JSX is already the switch and an option would be the duplication this config
  avoids. A kit's panel maps its rows rather than having them written, so nobody has JSX to leave
  out — which is why the question lands in the config here and nowhere else. A panel that wants
  something else entirely still composes it from `<DataGrid.VisibilityTrigger>`'s render function and
  `<DataGrid.VisibilityItem>`.

  **`VisibilityMenuProps` gains `isColumnPanel`, and a kit must branch its panel's shape on that
  rather than on `col.ordering`.** The two were the same question while a panel always carried the
  move pair, and are not once the pair can be absent: the HeroUI kit read "some item carries moves"
  as "render the column panel", so a drag-only panel fell back to its react-aria list box — which
  mounts no `<DataGridVisibilityItem>`, and therefore registered no row with the drag. The panel
  looked like a plain Columns toggle and dragging was silently gone; five browser specs caught it.
  `<DataGrid.VisibilityTrigger>`'s render function receives the same field. Each _control_ still
  follows the item — `col.ordering` for the pair, `<ColumnDragHandle />`, which self-hides, for the
  grip.

  HeroUI's move pair is now absent rather than disabled when an item carries no `ordering`, matching
  the shadcn kit: it used to render unconditionally with `col.ordering?.canMoveStart !== true`
  covering both "this column is at the end" and "this panel has no moves", which would have left two
  dead buttons beside every grip. The shadcn panel's popover takes its width from `isColumnPanel` for
  the same reason — a grip needs the room the arrows used to.

  What makes the panel a surface of its own rather than more of the header is the list its indices
  count in. The header registers the **visible** leaves, so a hidden column has no place in it at all;
  the panel lists the hidden ones precisely so they can be reordered, and commits under
  `ColumnMoveScope.All` — the same scope its move pair already used. So a column can be dropped onto a
  hidden neighbour in the panel and cannot in the header, in one grid, and both are correct.

  That distinction is now in the port. `DragSpec` takes a `surface` beside its `axis`, and both
  `DndDropEvent` and `DndDragOverEvent` report it. The pair is what an item registers under, and what
  decides the scope a drop is judged and committed under; no index is resolved from it, because a drop
  names the item it landed on by id. **An adapter must partition its library's index space by
  the pair, not by the axis alone** — the two surfaces' lists have different lengths, and the drag
  library requires each space to be contiguous, so sharing one would silently kill dragging on both.
  Both in-repo adapters now register `type` / `accept` / `group` as `<axis>:<surface>`, **and the id they
  register under as `<axis>:<surface>:<id>`** — the second half being a fix rather than tidiness. dnd-kit
  keys its registry by id across the whole manager, so the panel and the header, which list the same
  columns, replaced each other's registration: from the first time the column panel was opened, a header
  handle stopped starting a drag at all. The port's ids stay the grid's own, and an id containing the
  separator survives untouched. Neither prefix is the composite group key an earlier design considered
  and dropped: that one encoded a column's pin band and parent to enforce boundaries mid-drag, which
  `canDrop` and the core drop helpers do instead.

  **A kit writing its own adapter has to do the same.** The port hands you the axis, the surface and the
  id; the library underneath almost certainly wants a unique registration per surface, and the failure if
  it does not get one is silent and total.

  A kit that renders its own column panel composes it from `<DataGrid.VisibilityItem>`, which is the
  row element the drag moves — it carries the `column-visibility-item` slot, takes the kit's class, and
  works out its own index and scope, so both stay in `@ez-kit/data-grid-react`. Also exported as
  `DataGrid.VisibilityItem`.

  **One obligation comes with it: render one item per column the panel lists, and each one once.** The
  index a row registers is its position in that list, so a panel that renders a subset — a search box
  filtering the rows, a collapsed section — leaves gaps in the index space, and a gap stops panel
  dragging entirely with no error. Filter what a row _renders_, not which rows exist. Both kits simply
  map `<DataGrid.VisibilityTrigger>`'s `columns`, which is that list.

  Each panel grip is named for its own column — `Drag column: Salary` — because unlike the header, where
  every handle sits in its own cell beside the column name, a panel is a list of otherwise identical
  buttons. Both kits also style the dragged panel row the way they already styled a dragged header cell.

  A grid with no adapter, one whose panel offers no moves, or one whose panel takes the move pair
  instead, renders exactly the markup it rendered before and registers nothing. A column whose place the author fixed with `ordering: false` keeps its
  index — it must, or the space has a hole and nothing commits anywhere — and offers no grip.

- fd8f55d: Add the drag-and-drop port: the `DndAdapter` contract a UI kit's adapter implements, the
  `DragSpec` / `DragAxis` / `SortableItemHandle` / `DndDropEvent` vocabulary around it, a no-op
  default, and `dnd` on `createDataGrid` — the only way a grid is given a drag implementation.

  A grid whose bundle named no `dnd` produces exactly the DOM it did before: `useDndEnabled()` is
  `false`, which is what a drag handle renders behind, and `useSortableItem` hands back an inert
  handle. Each grid root publishes its own adapter
  — or an explicit none — so a grid nested inside a drag-enabled one does not inherit it.

  This package names no drag library and takes no new dependency; the mechanics arrive from a kit
  subpath as an optional peer.

- 57def5d: Give the row drag handle a system column of its own, `__drag__`

  With `ordering.row` on and a drag adapter bound through `createDataGrid({ dnd })`, the grid now puts
  the row's grip in a `__drag__` system column: first in the row, ahead of the selection checkbox,
  pinned at the start edge and fixed at `44` px. A grid with no adapter gets no such column — its rows
  still move through the actions menu.

  The handle used to live in a column the consumer wrote, and that column was an ordinary one: its
  track was `minmax(size, 1fr)`, so it took a share of the free width like any data column, and a
  `48` px drag column rendered several times as wide with the grip floating in the middle of it.
  - **`ordering.row.column`** configures the column like every other system column (`width`,
    `pinning`, `align`, `header`, `headerClassName`, `cellClassName`), or turns it off with `false`
    for a grid that places `<DataGrid.RowDragHandle />` itself — in a column's `cell.component`, or
    through a row's render function.
  - **`core.RowDragHandle`** is a new optional component slot: what the column and a row's
    `dragHandle` render arg place. Both kits register their own, so the grip wears the kit's glyph; a
    kit that registers none gets the shared, glyph-less handle. Additive — an external kit that wrote
    `satisfies FullGridComponents` keeps compiling.
  - **`messages.ordering.columnHeader`** (`'Row order'`) names the column's header cell for assistive
    technology, rendered visually hidden like the expand and actions columns'.
  - **`DRAG_COLUMN_ID`** (`'__drag__'`) and `SystemColumnType.Drag` are exported beside the other
    system column ids.

  **Migrating:** a grid that already renders `<RowDragHandle />` in a column of its own now shows two
  grips per row. Drop that column, or keep it and write `ordering: { row: { column: false } }`.

  Both kits' drag handles also drop from a filled primary button to a quiet, icon-sized ghost: no fill
  at rest, a muted glyph, and the kit's hover surface.

- cc18261: Row drag and drop — the first drag affordance, end to end.

  A row now registers itself with the drag adapter bound through `createDataGrid({ dnd })`, and the
  grid mounts that adapter's provider and commits a drop through the ordering API. One gesture
  produces exactly one change; the neighbours part by transform while the drag is in flight and no
  order is written until release.

  The handle is reachable two ways, and both are the same handle on the same row. Inside a column's
  own cell renderer:

  ```tsx
  { id: 'drag', cell: { component: () => <DataGrid.RowDragHandle /> } }
  ```

  or ready-made from the row's render arguments, beside `content` and the new `isDragging`:

  ```tsx
  <DataGrid.Row row={row}>
  	{({ dragHandle, content }) => (
  		<>
  			<td>{dragHandle}</td>
  			{content}
  		</>
  	)}
  </DataGrid.Row>
  ```

  The dragged row carries `data-row-dragging`. The name is namespaced deliberately: React Aria's row
  supports dragging natively and owns the plain `data-dragging`, overwriting anything passed to it.

  A row that cannot be dragged — no adapter bound, row ordering off, a group row — renders no handle
  at all rather than one that does nothing. A grid with no adapter renders exactly the DOM it did
  before.

  `@ez-kit/data-grid-core` gains one message key, `ordering.dragRow`, for the handle's accessible
  name. `@ez-kit/data-grid-heroui` gains `RowDragHandle`, the shared control wearing the kit's grip.

  A row's drag index is its position in the rows the body **renders** — the pinned top band, the
  centre, then the pinned bottom band — rather than TanStack's `row.index`, which counts a row among
  its _parent's_ children and so coincides with a rendered position only on page one of a flat,
  unfiltered grid. That is why dragging works on page two, under a column filter and with tree rows:
  the drag library requires each index space to be exactly `0..n-1` with no gap and no duplicate, and
  bails out of the whole space otherwise — silently, the handle working and the pointer moving while
  nothing displaces and nothing commits. Reading the rendered rows is also what keeps a row pinned
  under `keepPinnedRows` draggable after a page change or a filter has taken it out of the row model.
  A **virtualized** body is the one case this derivation cannot serve, and declares its own list
  instead — see the note on dragging a row in a virtualized grid.

- 5d0bd8b: Name the drag sensors instead of inheriting them, and stop `Alt+Arrow` moving a held item twice

  A keyboard drag has worked since the pointer drag did — `@dnd-kit/dom`'s default preset already
  mounted a keyboard sensor, so the gesture was there and undocumented. What changes is that both
  sensors are now named and passed explicitly: listing them at all is opting out of that preset, so the
  keyboard path no longer rests on an upstream default a minor release is free to move. Nothing about
  the keyboard sensor is configured; omitting it from the array would have deleted it, which is the one
  hazard in this block and is what the kits' unit tests now assert against.

  The keys are the library's, verified against its frozen defaults and now documented: focus the handle,
  `Space` or `Enter` to pick up, the arrows to move, `Space` or `Enter` to drop, `Escape` to cancel.
  `Tab` ends the drag and **commits** at the position the arrows reached — the library's documented
  behaviour, deliberately not overridden. Activation is handle-only in both paths, because the library
  compares the event target to the handle, which is what structurally keeps a pick-up away from the sort
  trigger and the selection checkbox beside it.

  Two behaviour changes come with the explicit sensors.

  **A mouse drag from a handle now needs a small movement before it starts.** Upstream left the mouse
  entirely unconstrained when the target is the handle — no distance and no delay — and since the
  activator here is always a handle, that branch covered every mouse drag this grid has ever started: a
  plain click that twitched a pixel was a drag. The mouse now takes the same distance the library
  applies to every pointer it does constrain, and still no delay. Touch keeps its press-and-hold delay
  and tolerance verbatim, as does the pen branch. Every threshold is a named constant in each kit's
  `dnd.tsx` rather than a figure retuned here.

  **A fix:** `Alt+Arrow` used to move a row — or a column — **twice** per press while that same item was
  being dragged with the keyboard, once through the grid's own reorder shortcut and once through the
  drag. Both handlers now stand down for the item being held, and a different row's `Alt+Arrow` still
  works meanwhile.

  Nothing is removed and no option is added. Two kit differences are documented rather than fixed, both
  React Aria's: `Alt+Arrow` row reordering does not reach the HeroUI kit ([#223](https://github.com/ez-kit/ez-kit/issues/223)),
  and on `Tab` mid-drag the shadcn kit keeps focus on the handle while HeroUI's focus leaves the table.
  A keyboard drag is narrated from the message catalogue, which ships in this same release; the
  **Drag and drop** page documents the keys and the announcements together.

- df96bef: A row can now be dragged in a **virtualized** grid.

  The row axis was the one surface a windowed body shut out: it rendered a slice while every rendered
  row registered its position in the _whole_ row model, so the zeroth sortable of a window starting at
  row 5 claimed index `5`. The library behind the adapter requires each group's space to be exactly
  `0..n-1` and returns on the first frame otherwise — silently. The handle worked, the pointer moved,
  nothing displaced and nothing committed.

  A virtualized body now **declares** the rows it renders, and a row takes its drag index from that
  declaration rather than deriving one from the table. Everything else — the built-in non-virtual body,
  a hand-written one — keeps the derivation, which is what it renders.

  The second defect only appeared once the first was fixed, and it failed invisibly. The dragged row
  unmounted as soon as the window scrolled past it, putting a hole in the space it had just left; from
  then on the element under the pointer was the drag library's own clone rather than the grid's row, so
  the gesture looked alive while the drop landed the row at the **top** of the grid. (It resolved the
  source to `-1` and clamped it to zero — the shape of the contract at the time, recorded as the
  history of this fix: a drop now names the item it landed on by id, and the port carries no index at
  all.) The row now records itself as the active drag and the body builds
  its list as the window _plus_ the held row, so holding a row keeps both its registration and the
  space's density.

  The row virtualizer is also keyed by row id rather than by window position. A commit rewrites the
  order underneath it, and a positional key would hand one row's measured height and element to
  whichever row later took its slot.

  No new option, on the grid or on the drag port: a virtualized grid drags with the same handle in the
  same column as any other. There is a **Virtualized row drag** example on the drag and drop page.

- 16d63fa: Virtualized body rows are now positioned in normal flow, with the window offset by the body's own
  band — the tbody's `padding-top` / `padding-bottom` — rather than by a per-row `transform`, and the
  scroll range reserved with `min-height` rather than a fixed `height`. A row dragged in a virtualized
  grid now displaces its neighbours while the pointer is down, exactly as it does in a non-virtualized
  one, and a one-place drag commits wherever it is released. The infinite loader is in flow after the
  band and so sizes to its own content, which retires the fixed allowance that used to budget for it
  and keeps a wrapped error message from being clipped.

  While a row is held, a virtualized body now renders the arrangement the drag is showing — the order
  with the held row moved to where the pointer has carried it — rather than the saved order. Before,
  the neighbours stopped moving aside for the rest of the gesture once the drag's auto-scroll had
  turned the window over, because the body re-rendered the held row at its old place while the drag
  library had moved it. Nothing is committed mid-gesture: `ordering` and `onOrderChange` still change
  only on release, and `Escape` restores the saved order. The drag port gains an optional
  `DndProviderProps.onDisplace`, which both kits' adapters call for every hover the grid allows; an
  adapter of your own that does not call it keeps working, and only loses the displacement after a
  window turnover.

  One consequence is worth checking if you style the grid yourself: a vertical `margin` on
  `[data-slot='tr']` used to be inert in a virtualized grid, because the rows were out of flow. Now
  that they are in flow it shifts the band's geometry, and by a different amount depending on the UI
  kit — where the tbody is a grid container the adjacent rows' margins add up, and where it is a block
  they collapse to the larger of the two. Size rows with `height` or padding rather than with a
  vertical margin.

  Also fixes pinned-row stacking in a virtualized grid: the scrollport never stamped
  `data-sticky-header` / `data-sticky-footer` in virtualized mode, so pinned-top rows stuck at the
  scrollport's own edge and sat under the sticky header instead of below it.

- 0c06604: A keyboard focus model for kits that bring none

  Crossing a shadcn grid cost **10 to 14 `Tab` presses, growing with the row count** — the user
  walked every sort trigger, checkbox and menu button in turn — and the arrow keys did nothing at
  all. `@ez-kit/data-grid-react` now carries the focus model an ARIA grid is supposed to have:
  - the whole grid is **one tab stop**, and nothing inside a cell is in the tab order
  - arrows move between cells, `Home` / `End` to the ends of the row, `Ctrl` with them to the ends
    of the grid, `PageUp` / `PageDown` by ten rows
  - `Enter` or `F2` hands the caret to the cell's own controls, `Escape` brings it back to the cell
  - the cells carry `grid` / `row` / `gridcell` / `columnheader`

  **It is opt-in per kit, through `createDataGrid({ keyboardNavigation: true })`, and deliberately
  not a grid option.** HeroUI's table is React Aria's, which brings a roving focus manager already;
  a second one there would fight it for the arrow keys. A `keyboard: false` in the grid config
  would therefore change nothing at all in that kit — an option that type-checks clean and silently
  does nothing, which is the defect class `REQUIRED_FEATURE` already warns about for unregistered
  features. So the switch sits beside `components` and `features`, where it reads as what it is: a
  statement about what the bundle brings. The shadcn kit sets it; the heroui kit does not. A
  consumer composing their own bundle decides for themselves, which is also the way to turn the
  model off. A per-grid switch stays addable later without a break.

  Nothing changes for a bundle that says nothing: no roles, no `tabIndex`, no key handler, and the
  same DOM as before.

  Two things the model must not take, both pinned by tests: `Alt+Arrow`, which moves a column or a
  row, and anything raised while a cell is open for editing — `cell.tsx` runs the editor's own
  `Enter` / `Escape` pair. Inside a cell's controls the model takes only `Escape`.

  The model is imperative on purpose. Cells render a static `tabIndex={-1}` and the single stop is
  moved by writing one attribute, so an arrow press re-renders nothing; holding the address in React
  state would re-render every cell of the grid on every keystroke. Addressing is by document
  position rather than a row/column index pair, because `ThProps` / `TdProps` carry no
  `RefAttributes`, because the three row groups render in visual order anyway, and because a
  virtualized grid has no element for an off-screen row to index.

  `apps/docs/e2e/packages/data-grid/a11y/keyboard-navigation.spec.ts` drives it in a real browser
  for both kits, asserting behaviour rather than which library produced it.

- e39e8c2: Export every compound member by name beside `DataGrid.X`

  `DataGridToolbar`, `DataGridTable`, `DataGridHeader`, `DataGridBody`, `DataGridFooter` and the rest
  are now exported individually, under the names their `DataGrid*Props` types already used, plus
  `DataGridRoot` — the root without the statics. `DataGrid.X` is unchanged and keeps working; this is
  purely additive.

  Naming one component no longer costs the whole namespace. The compound is a single object literal
  of all 29 components, so reading one key off it keeps every one of them: measured with esbuild
  (minified, gzipped, React external) `DataGrid` costs 34 272 bytes whatever a call site renders,
  while a grid composed from ten named components costs 19 265. Roughly 9 500 of either figure is the
  shared floor, so the components themselves go from about 25 kB to about 10 kB.

  The heroui kit is where the cost was found: its table adapter split `<DataGrid.Footer>` out of
  HeroUI's React Aria collection with `child.type === DataGrid.Footer`, and that one key read
  anchored all 29 components into the kit's `./core` entry — 40 658 gzipped bytes, against 16 139
  with the check naming `DataGridFooter` directly. That adapter no longer needs to split anything,
  so the entry ends this release at 10 522, but the rule stands for any kit that reaches for a
  single component, and `apps/docs/test/tree-shaking.test.ts` pins it.

- 6827856: Remove `extendDataGrid`

  Registering a custom cell type is now the `cellTypes` argument to `createDataGrid` and nothing
  else. `extendDataGrid` re-invoked that same factory with the same `components`, `features` and
  `defaults` while merging its argument into the registry — sugar for one call, on the one path the
  docs do not recommend.

  ```diff
  -import { extendDataGrid } from '@ez-kit/data-grid-heroui'
  +import { allDataGridFeatures } from '@ez-kit/data-grid-core/features/all'
  +import { allComponents, cellTypes } from '@ez-kit/data-grid-heroui'
  +import { createDataGrid } from '@ez-kit/data-grid-react'

  -export const { DataGrid, createColumns } = extendDataGrid({ rating: ratingCellType })
  +export const { DataGrid, createColumns } = createDataGrid({
  +	components: allComponents,
  +	cellTypes: { ...cellTypes, rating: ratingCellType },
  +	features: allDataGridFeatures,
  +})
  ```

  The replacement gives up nothing in typing: `createColumns` off the hand-built bundle rejects an
  unregistered `type`, and checks a custom type's `config`, exactly as the extended bundle did —
  verified against the built `.d.ts` rather than the source tree, which is where that guarantee had
  been lost before. What it costs is three imports, and what it buys is that the two other axes are
  visible at the same call: naming only the component groups and features a grid renders is where
  the bundle saving actually lives, and `extendDataGrid` could express neither.

  A project that already builds its own bundle never needed it — the custom type is a key in the
  `cellTypes` literal it is already writing. A project on the kit root's prebuilt `DataGrid` writes
  the three aggregates above, which is that same grid with a wider registry.

  `DataGridBundle` loses the member, so an external kit that names the type sheds a field it did not
  implement. The shadcn registry item drops the export too; a consumer who ran `shadcn add` before
  this owns that file and keeps whatever they have until they re-run it.

### Patch Changes

- e6d0171: Name every missing UI-kit component, not nine of them

  `<ComponentGuard>` turned a missing component into a named error for 9 of the 39 the contract
  requires — the structural primitives plus three a definitively present config calls for. The other
  30 reached React as `undefined` and crashed as "undefined is not a component", or, when the kit
  omitted a whole group, as "cannot destructure property 'LoadingRow' of undefined" — one level away
  from the cause.

  The guard now has a second, lazy half. In development `useGridComponents()` hands back the registry
  wrapped so that a required component the kit never registered resolves to a placeholder; **rendering**
  it throws the same named error, naming the key and its group.

  Throwing on the render rather than on the read is what makes it safe. Half the package destructures
  a group eagerly and renders only part of it — `header-cell.tsx` takes `SortIndicator`, `Resizer` and
  five filtering components in one go, then renders whichever the column asked for — so a guard that
  fired on the read would fire on every header cell of a grid that sorts nothing, in a kit that never
  claimed to support sorting.

  Nothing changes for a kit that writes `satisfies FullGridComponents`, which is complete at compile
  time, and nothing changes in production, where the registry is read directly. `<ComponentGuard>`
  stays for what it is uniquely good at: `ConfirmDialog` and `FormShell` render on an interaction that
  may be a dozen clicks into a flow, and a config that asks for them says so at mount.

- 22912f2: Fix: reading the component registry outside a grid no longer throws an unnamed error.

  `useGridComponents()` is typed `FullGridComponents`, and its context default was
  `{} as FullGridComponents` — a type claiming every feature group while the value held none. The
  ordinary reading shape is `const { Button } = useGridComponents().core`, so outside a `<DataGrid>`
  that threw `Cannot destructure property 'Button' of undefined`, naming neither the slot nor the
  reason. Every one of the fifty-odd readers in the package carried it.

  The default is now one empty object per feature group, built from the feature set so a new group
  cannot be forgotten. A component rendered outside a grid reads `undefined` for a slot, which is what
  it already reads _inside_ one for an unregistered optional slot — so the two cases finally behave the
  same.

  **A missing slot deliberately stays `undefined` rather than becoming an error.** Branching on it is a
  supported shape — `const { Tooltip } = useGridComponents().core; if (!Tooltip) …` — and a dev-mode
  throw was written, measured against the suites and reverted: it failed 25 cases across the two kits,
  all of them that exact pattern. Reporting a slot a kit _should_ have registered remains
  `ComponentGuard`'s job, inside a grid, where "should" is knowable.

- Updated dependencies [0c06604]
- Updated dependencies [94a0c4d]
- Updated dependencies [00e6169]
- Updated dependencies [0e3f40c]
- Updated dependencies [e859429]
- Updated dependencies [07111b7]
- Updated dependencies [7d999e6]
- Updated dependencies [48c0028]
- Updated dependencies [ede6b9c]
- Updated dependencies [14ba3d6]
- Updated dependencies [57def5d]
- Updated dependencies [cc18261]
- Updated dependencies [9e8a879]
- Updated dependencies [fbfc9b9]
  - @ez-kit/data-grid-core@0.9.0

## 0.9.0

### Minor Changes

- c35206c: **`<DataGrid.BottomBar>`, and `data-slot='pagination-row'` renamed to `'bottom-bar'`.**

  The strip below the table is now a compound member, the counterpart of `<DataGrid.Toolbar>` on the
  other side of the table. Given no children it renders the page controls — the size selector and the
  pagination — which is the arrangement `BottomBarLayout` mounts it for. Given children it holds those
  instead, laid out as one row with two ends. It takes `className` and `style`, handed to the element
  as-is.

  It is named for the region, not for the pagination that usually fills it: a grid composing its own
  layout may put a selection count, a summary or an export button down there, and the kits' rule for
  un-centring the pagination keys on the child rather than on the bar, so a bar holding something else
  is untouched by it.

  Not `Footer`: that name is the `<tfoot>` counterpart of `<DataGrid.Header>`, built from each
  column's `footer`. This element is a region of the grid's shell, outside the table.

  **Breaking:** hand-written markup carrying `data-slot='pagination-row'` loses the kits' layout for
  it. Use `<DataGrid.BottomBar>` (or rename the attribute to `bottom-bar`).

- ce829bb: Add `useDataGridHeaderCell()`, `useDataGridRow()` and `useDataGridCell()` — the three composition
  nodes, readable from a hook as well as from a render function.

  A render function can only be written at the `<DataGrid.HeaderCell>` / `<DataGrid.Row>` /
  `<DataGrid.Cell>` call site, because its parts arrive as arguments, so a layout that customised one
  header cell had to carry the whole table tree inline. The same object is now published to a hook,
  so the body can be a component that takes no props.

  Nothing changes for existing code: each component builds the object once and both passes and
  publishes it, so the two forms cannot drift apart. `content` on the row and `value` on the cell are
  resolved on first read, which keeps the row's existing skip — a static child that never asks for the
  default cells still does not build them.

- cd20119: **Breaking: the grid's layout moves from config to JSX. Eight placement options are removed, and
  `core.Layout` replaces the default layout.**

  Where a control sits — and whether it is mounted at all — is now said by rendering it. These eight
  options said it instead, and are gone:

  | removed                   | write this instead                                                        |
  | ------------------------- | ------------------------------------------------------------------------- |
  | `filtering.chips`         | `<DataGrid.ActiveFiltersBar />` where you want the strip                  |
  | `filtering.panel`         | `<DataGrid.FilterPanel />` where you want the panel                       |
  | `filtering.toolbar`       | `<DataGrid.ClearFiltersButton alwaysShow />` — `alwaysShow` is now a prop |
  | `filtering.variant`       | see below                                                                 |
  | `globalFiltering.toolbar` | `<DataGrid.Toolbar start={<DataGrid.GlobalFilterInput />} />`             |
  | `pagination.pageSizer`    | `<DataGrid.PageSizer />` where you want it, or `<DataGrid.BottomBar />`   |
  | `sorting.toolbar`         | `<DataGrid.SortMenuTrigger />`                                            |
  | `visibility.toolbar`      | `<DataGrid.VisibilityTrigger />`                                          |

  Gone with them: `FilteringVariant`, `FilterPanelPlacement`, `GlobalFilterPlacement`,
  `PageSizerPlacement`, the object forms `FilterChipsConfig` / `FilteringToolbarConfig` /
  `FilterPanelConfig` / `GlobalFilterToolbarConfig` / `PageSizerConfig`, the wrappers
  `ReactSortingConfig` / `ReactVisibilityConfig` (their only field was `toolbar`, so `sorting` and
  `visibility` now resolve through core's own config), and six `Normalized*` shapes.
  `FilterChipsPosition` **stays** — it is now the closed set for `<DataGrid.ActiveFiltersBar position>`,
  which both kits style off `data-chip-position`.

  They were never statements about the grid: they were arguments to the default toolbar and layout
  that had leaked into the table's config, and the controls proved it — `VisibilityTrigger`,
  `SortMenuTrigger` and `GlobalFilterInput` never read one. What made it worth a break is the rate of
  growth: every new arrangement cost a new enum value, and the arrangement the last one bought is a
  line of JSX. `<DataGrid.Toolbar>` is now a pure container that reads no config.

  **`filtering.variant` dissolves into `<DataGrid.HeaderCell>`.** It was one enum on two axes —
  `'panel'` answered "is there a filter in the header", `'inline'` / `'popover'` answered "what does it
  look like" — which is why filters in the header **and** in a panel was inexpressible. The render
  function now hands back `filterPopover` beside `filter`: not rendering `filter` takes it out of the
  header, rendering `filterPopover` gives the popover, and rendering `filter` while
  `<DataGrid.FilterPanel />` is mounted gives both, driving one `columnFilters` value.

  **`core.Layout` is a new optional component slot.** The grid's body resolves as
  `children ?? core.Layout ?? <DataGrid.Table />`, so register a layout once on the provider and every
  grid below it gets that shell; pass `children` to override one grid. It sits in the optional tier
  beside `TableWrapper` / `TableScroll`, so an external kit that wrote `satisfies FullGridComponents`
  keeps compiling.

  Four presets ship from `@ez-kit/data-grid-react`, as pure composition with no authored class:
  `DefaultLayout` (toolbar / table / pagination), `BottomBarLayout` (page sizer beside the page
  controls), `FilterPanelLayout` (the filter panel in the toolbar, a chips strip, page sizer below) and
  `PopoverFiltersLayout`. **Both kits bind `DefaultLayout` in their prebuilt `DataGrid`**, so
  `<DataGrid data columns features />` from a kit is unchanged. A grid composed through
  `createDataGrid` registers its own.

  **The two action bars are placed by the layout that renders them, and by nothing else.** All four
  presets write `<DataGrid.DraftBar />` and `<DataGrid.SelectionBar />` last, which is where the
  default `floating` bar belongs — it overlays the rows, and document order keeps it out of the tab
  order until there is something to act on. `selection.bar.variant` still says what the bar _looks
  like_, an in-flow strip against an overlay, and no longer says where it goes: a grid that sets
  `inline` writes its own layout with the two bars above `<DataGrid.Table />`. That last bit is the
  one arrangement the presets no longer cover for you, and it is the point — a config value deciding
  an element's position is the thing this release removes, and the bars were the last of them.

  **One behaviour is not preserved.** `DefaultLayout` mounts no page sizer. The old default mounted one
  when the author _wrote_ `pagination.items`, and the resolved `items` falls back to a default list
  under any paged pagination — so a preset gating on it would mount a selector on every paginated grid
  rather than restoring the old rule. Write `<DataGrid.Toolbar start={<DataGrid.PageSizer />} />`, or
  use `BottomBarLayout`. `pagination.items` now documents that it permits page sizes and mounts
  nothing.

  This is not a bundle-size change. The removed flags cost zero bytes — the toolbar imported its
  controls unconditionally — and `@ez-kit/data-grid-react`'s main entry does not tree-shake today
  regardless, because the compound namespace is assembled with 29 impure top-level assignments. That
  is a separate fix; `core.Layout` and the presets are what will let it pay off.

- 7386f53: **The action bar's draft section reads as a glyph and a number per axis, and says the rest in
  words once.**

  It used to write `Unapplied` and then a worded pill per pending axis — `2 sorts`, `1 filter`,
  `search`. Two defects. Two of the three segments are counted phrases and the third is a bare
  word, so a pending search alone read `Unapplied search`, which parses as one noun phrase rather
  than as a list; with all three it was `Unapplied 2 sorts 1 filter search`, a chain with no
  conjunction. And since the selection and the draft became sections of one bar, that section has
  half the width it used to.

  The counts are now `Unapplied ⇅2 ▽1 ⌕` — each kit picks its own glyphs, an empty axis is still
  not drawn, and search carries no number because it is only ever there or not, which is what
  removes the grammar problem rather than papering over it. The words move into one string used
  twice: the section's `aria-label`, and the tooltip over the counts. The screen-reader name is
  strictly better than before, where it was the generic `Pending changes`.

  New dictionary entry, `messages.draft.summary`. It is handed the segments the existing
  `draft.sorts` / `draft.filters` / `draft.search` entries produced, plus `draft.label`, and joins
  them — so an override of one segment carries into the long form, and the separators are the
  language's rather than hardcoded:

  ```ts
  messages: {
  	draft: {
  		summary: ({ label, parts }) => `${label}: ${parts.join(', ')}`, // the default
  	},
  }
  ```

  Adding it is additive for a partial dictionary: messages resolve by a per-group merge, so an
  override that names some of `draft` keeps the defaults for the rest. `draft.pending` stays as the
  name for the case the bar cannot enumerate. A consumer who built a **complete** `GridMessages`
  object rather than a partial one must add the key.

  **New optional component slot, `core.Tooltip`** — `FEATURE_OPTIONAL_COMPONENTS`, beside `Root`,
  `TableWrapper`, `TableScroll` and `Layout`, so it is additive: a kit written `satisfies
FullGridComponents` keeps compiling and keeps its current rendering. A kit that registers none
  gets the counts rendered unchanged — the meaning is on the element as its accessible name either
  way, so what is lost is the hint, not the information. Its contract is two props, `content` and
  `children`, and it must adopt its child rather than wrap it: the grid hands it elements sitting
  in a flex row. Both kits register one.

- c35206c: The grid now renders a root element around everything it draws — toolbar, filter panel, chips,
  table, bottom bar and the action bars — stamped `data-slot='grid-root'`.

  Until now a grid was a run of siblings in its parent's flow, so a parent that lays its own children
  out (`display: flex`, `grid`, a `gap`) laid out the grid's pieces instead of the grid. **This adds
  one `div` to every grid's DOM**, which changes nothing for a block parent and is the fix for every
  other one.

  It comes with the two ways to reach it. `layout.classNames.root` classes it, joining across the
  option layers like `wrapper` and `scroll` — which is where a card's frame around the bars belongs,
  since it is the only box that encloses them. `core.Root` replaces the element, in the optional
  tier beside `TableWrapper` / `TableScroll`, so a kit that registers nothing keeps the plain `div`.

- d2bac42: **`<DataGrid.HeaderMain>` and `<DataGrid.HeaderExtras>`, so composing a header cell no longer means
  hand-writing a `div`.**

  `HeaderCell`'s render function replaces the cell's content entirely — there is no "default plus my
  change" form, and none is planned, because a partial one is the runtime registration the
  composition model exists to avoid. The consequence was that a header wanting one thing changed —
  the filter in a popover rather than inline, or no filter at all — had to restate the wrapper the
  default renders, as `<div data-slot='header-main'>`. Every layout preset, example and docs snippet
  that composed a header carried that literal: eleven of them, against one module that owns the slot.
  A rename would have gone red in two stylesheets and stayed silent at all eleven.

  Both components render the slot with a plain `div`, spread the props they are given, and write
  `data-slot` last so a caller cannot overwrite it. `HeaderCell`'s own default content is built from
  them, so each literal now lives in exactly one place.

  They are also injectable. `HeaderMain` / `HeaderExtras` join `core` in the **optional** component
  tier beside `TableWrapper`, `TableScroll`, `Layout` and `Tooltip` — a kit may supply either and
  needs neither, because the package has a correct answer without one. That tier is `Partial` inside
  `FullGridComponents`, so a kit that wrote `satisfies FullGridComponents` keeps compiling and keeps
  its current rendering; nothing here is breaking. Neither shipped kit binds them: shadcn styles
  `header-main` through the structural stylesheet and heroui styles `header-extras` through its own,
  which is exactly the case the optional tier is for.

  `HeaderMainProps` and `HeaderExtrasProps` are exported beside `TableWrapperProps`.

- 755b7d4: **Breaking: the selection bar and the draft bar become one `<DataGrid.ActionBar />` with a live
  section per concern.**

  `DataGrid.SelectionBar` and `DataGrid.DraftBar` are removed. One slot replaces both:

  ```diff
  -<DataGrid.DraftBar />
  -<DataGrid.SelectionBar />
  +<DataGrid.ActionBar />
  ```

  They were documented as one bar with two contents and implemented as two components that each
  drew a whole bar — its own sticky anchor, surface and shadow — kept apart by a `return null`
  inside the selection one. That gate read `rowSelection` and nothing else, so a draft edit (a
  sort, a column filter, a search term) never re-ran it: with rows selected, staging a sort
  mounted **both** bars at the same sticky position, overlapping. A narrower subscription is not
  the fix — two pieces of chrome pretending to be one bar can only agree while every gate hiding
  one of them re-runs in lockstep with the other.

  **Both sections are now live at once.** The selection used to stand down during a draft, on the
  grounds that applying a query can drop the selected rows and leave a bulk action on a stale set.
  That hazard is already handled a level down: the selection is valid against the _applied_ query,
  which is what the user is looking at, and `table.draft.apply()` clears the row selection in the
  same state change. So the bulk Delete stays enabled beside a pending draft and the count is
  interactive, where it was a dead chip.

  Renaming, for a custom bar:

  | removed                                | write this instead                                                |
  | -------------------------------------- | ----------------------------------------------------------------- |
  | `<DataGrid.SelectionBar>{({ count })}` | `<DataGrid.ActionBar>{({ selection })}` → `selection.count`       |
  | `<DataGrid.DraftBar>{({ pending })}`   | `<DataGrid.ActionBar>{({ draft })}` → `draft.pending`             |
  | `SelectionBarProps` / `DraftBarProps`  | `ActionBarProps`                                                  |
  | `DraftBarProps.selectedCount`          | `selection.count` — one count, owned by the section that shows it |

  The render function receives `{ open, variant, selection, draft }`. **Both sections are optional
  — guard on them**: `selection` is absent when selection is off, `bar: false`, or no selection
  feature is registered; `draft` is absent when `draft` is off or the draft is clean. `open` stays
  independent of either, so a bar that animates out still renders while it does.

  For a UI kit, the component contract changes shape: `core.ActionBar` is required, and
  `GridFeature.Selection` / `GridFeature.Draft` are gone — neither feature owns a kit component any
  more, so the tier types `GridSelectionComponents` and `GridDraftComponents` go with them. A kit
  written `satisfies FullGridComponents` gets a compile error rather than a runtime crash. The
  heroui kit's `./selection` and `./draft` subpath exports are removed for the same reason.

  Unchanged: `selection.bar` and everything under it, including `variant` — the config key never
  moved, and it still says what the bar _looks_ like while the layout says where it goes.

  The shadcn registry item served from this site loses one file: `components/ui/action-bar.tsx`, a
  primitive nothing in that kit ever imported — not the old `SelectionBar`, not the `ActionBar` that
  replaced it. Nothing breaks by its absence, and a project that already ran `npx shadcn add` keeps
  its copy; re-running the command simply stops copying 644 lines of dead code, and stops declaring
  the `action-bar-group` / `action-bar-item` slots that kit never renders. The HeroUI kit keeps its
  own counterpart, which its bar genuinely uses.

- da30181: The header's sort affordance is a real `<button>`, and the shadcn kit's sort arrow is clickable
  again.

  `[data-slot='sort-trigger']` was a `role='button'` div with a hand-written `Enter` / `Space`
  handler and a predicate that dropped any click originating on an interactive descendant. The
  predicate existed so that a control a consumer put in `column.header` would not fire the sort as
  well — but it could not tell such a control from the kit's **own** sort arrow, which shadcn
  rendered as a `Button` (`tabIndex={-1}`, no handler: a button in looks only). So every click on
  the arrow was discarded, and the arrow sits at the header's centre, which is where a pointer
  lands. HeroUI, whose indicator was always a bare icon, was never affected.

  The predicate is gone. The affordance is a `<button type='button'>` when the column sorts and a
  plain box when it does not, the click handler is `getToggleSortingHandler()` and nothing else, and
  shadcn's `SortIndicator` is a `<span>`. The structural stylesheet resets the UA's button styling on
  the slot, so both kits' headers look unchanged.

  `Enter` and `Space` are still handled explicitly, and that is not an oversight: HeroUI's `Th` is
  React Aria's, and React Aria's grid keyboard manager calls `preventDefault()` on the bubbling
  keydown — a cancelled keydown activates nothing, so a native button would never see the click.
  The handler runs at the target, where the event still arrives intact, and calls `preventDefault`
  itself so that a kit which does **not** cancel does not sort twice per keypress. What it no longer
  does is ask where the event started.

  **Interactive content in `column.header` is no longer supported.** It renders inside the button,
  and a nested `<button>` is invalid HTML. A header that needs a control composes
  `<DataGrid.HeaderCell>` and places it beside `sortTrigger` rather than inside it — see
  [Column headers](https://ez-kit-docs.vercel.app/docs/data-grid/layout/composition#column-headers).

  `Alt+Arrow` column and row reordering are untouched: those are keyboard chords on the `<th>` /
  `<tr>`, not clicks on a control, so they still ask whether focus sits in a text field that owns
  the chord — the narrow predicate that remains.

- c35206c: `<DataGrid.Toolbar>` accepts a `className`, with or without `children`, and the kits merge it into
  the bar's own class with `cn` — so a utility that collides with one of theirs replaces it. This is
  what lets a toolbar be re-used as the header bar of a framed grid: both kits give the bar an `mb-2`
  meant for a toolbar standing free above the table, and `mb-0` now removes it.

### Patch Changes

- e047016: **A partial import of the package root no longer pulls the whole compound namespace when you
  bundle with esbuild.**

  The 29 components hung off `DataGrid` were attached by top-level `DataGrid.Toolbar = Toolbar`
  assignments, which esbuild cannot drop — so each one anchored its component and everything that
  component reached, and any import from `@ez-kit/data-grid-react` paid for ~92% of the package.
  They are now one `/* @__PURE__ */`-annotated `Object.assign`, which esbuild drops when nothing
  uses the namespace.

  **If you bundle with Rollup, Vite or Next, this changes nothing for you** — both Rollup 4 and
  Turbopack were measured and already dropped the namespace on the old form, byte for byte the same
  as on the new one. Webpack was not measured. The change cannot make any bundler do worse.

  Measured on the built output with esbuild (`--bundle --minify`, React external):

  | imported           |  before |   after |
  | ------------------ | ------: | ------: |
  | `useDataGridTable` | 155 370 |  27 901 |
  | `DefaultLayout`    | 156 115 |  83 759 |
  | `DataGrid`         | 155 370 | 155 313 |
  | whole surface      | 168 998 | 168 942 |

  No API change: `DataGrid.Toolbar`, `DataGrid.Table` and the rest are exactly as before. Read the
  `DataGrid` row as the honest one — that name _is_ the whole namespace, so it costs what everything
  costs, and what got cheaper is every import that never asked for it. A grid composed out of
  `DataGrid.X` members is unchanged for the same reason: writing one reaches the value that carries
  all 29. Composing through `createDataGrid` and the kits' per-group subpaths is still the path where
  what you name decides what ships.

- Updated dependencies [7386f53]
  - @ez-kit/data-grid-core@0.8.0

## 0.8.0

### Minor Changes

- c5dcdc5: Column pinning speaks `start` / `end` instead of `left` / `right`, everywhere.

  TanStack Table v9 removed physical `left` / `right` from `Column.getStart` / `getAfter` / `pin()`
  entirely, so this is not a preference: a pinned column is now named by the edge it sticks to in the
  reading direction, and it flips under RTL the way `align` and `Toolbar.start` / `Toolbar.end`
  already do. **Row pinning is unchanged and stays `top` / `bottom`** — a vertical axis has no
  logical names and nothing about it flips.

  It is one idea and **eight separate things to change in your code**. Each is listed because the
  first five fail differently from the last three, and two of them fail silently.
  1. **The column option value.** `pinning: 'left'`, `pinning: { side: 'left' }`,
     `pinning: { initialSide: 'right' }` are `'start'` / `'end'`, and `ColumnPinSide.Left` / `.Right`
     are `.Start` / `.End`. This is the one most consumers hit, because it is in the column
     definitions.
  2. **`initialState.columnPinning` and `state.columnPinning` are `{ start, end }`**, upstream's
     shape, not `{ left, right }`. **This one fails silently**: a stale key is accepted and ignored,
     so `initialState={{ columnPinning: { right: ['name'] } }}` merges to "nothing pinned" rather
     than throwing.
  3. **`GridMenuIcon.PinLeft` / `.PinRight` are `.PinStart` / `.PinEnd`.** These are required keys of
     the icon map, so supplying your own is a compile error rather than a silent one — the only part
     of this rename that cannot fail open.
  4. **`messages.columnMenu.pinLeft` / `.pinRight` are `.pinStart` / `.pinEnd`.** A translation
     override keyed on the old name reverts to English; whether your compiler catches it depends on
     how exactly your `messages` object is typed, so treat it as silent. The English defaults are
     deliberately unchanged — they still read "Pin Left" / "Pin Right", because the key names the
     axis and the wording names what an LTR reader sees, exactly as `moveStart` reads "Move left".
  5. **`ColumnActionId.PinLeft` / `.PinRight` are `.PinStart` / `.PinEnd`, and so are the ids they
     carry** — `'pin-left'` / `'pin-right'` are now `'pin-start'` / `'pin-end'`. Those values reach
     the DOM as menu-item ids, so a menu customisation or a test selector keyed on one stops
     matching. Renamed rather than left alone because `PinStart: 'pin-left'` would have been the only
     member on that object whose value contradicts its key, two lines from `MoveStart: 'move-start'`.

  If you style the grid yourself — or you ran `npx shadcn add` and copied the kit into your project —
  three more: 6. **`data-pinned` and `data-pin-shadow` carry `start` / `end`** on a column. (On a row,
  `data-pinned` is still `top` / `bottom`.) 7. **`--dg-pin-left` / `--dg-pin-right` are `--dg-pin-start` / `--dg-pin-end`, and
  `--dg-pin-{left,right}-shadow` are `--dg-pin-{start,end}-shadow`.** A copied `styles.css` keeps
  your old rules against the new variable names, and your own overrides stop applying — with no
  error, because a CSS custom property that no longer matches just falls back. 8. **Pinned cells are positioned with `inset-inline-start` / `inset-inline-end`**, not `left` /
  `right`, so an override written against the physical properties no longer wins the way you
  expect.

  Under the hood the measurement went logical with the names, which is what makes RTL actually work
  rather than merely read correctly: the pin-shadow offsets are measured from the overlay's own
  inline edges and applied as inline insets, and the scroll-shadow booleans are computed from
  `Math.abs(scrollLeft)`, because `scrollLeft` is signed under RTL. `box-shadow` has no logical form,
  so each kit restates the offset's sign under `[dir='rtl']`.

  Note that the grid's `direction: 'rtl'` option tells the grid which way it is laid out; it does not
  lay the page out. Set `dir='rtl'` on a wrapping element as well, as you would for any RTL content.

- c5dcdc5: Compound composition no longer costs you the default, and a bundle can bind its feature set.

  `createDataGrid({ features })` states the set once for a bundle, making `features` optional on the
  returned `useDataGrid` and `DataGrid` while the return type still carries it out. A call site that
  names a set anyway replaces the bound one rather than merging with it, so a single grid can still
  run narrower than the bundle it came from. The unbound bundle is unchanged — `features` stays
  required, which is what every grid built from a kit package still writes.

  `<DataGrid.Cell>`, `<DataGrid.Row>` and `<DataGrid.Body>` now hand back what they would have
  rendered, the way `<DataGrid.HeaderCell>` always has. A cell's render function receives `content`
  — its system control, open editor or cell-type view, already resolved; a row's receives its default
  cells; a body's receives `content` plus the six parts it composes (`creatingRow`, `pinnedTopRows`,
  `centerRows`, `pinnedBottomRows`, `loadMoreFooter`, `refetchOverlay`). Wrapping the default no
  longer means reimplementing it.

  **Breaking for a custom `<DataGrid.Body>`.** The loading skeleton, the empty and no-results
  fallbacks and the virtualized body are now checked **before** `children`, where they used to be
  checked after. Each renders a `<tbody>` of its own, so none can be handed over as content — and
  while `children` came first, supplying one silently switched all four off. That was survivable
  when a custom body was a rare, deliberate act; it is not, now that `content` makes "keep the
  built-in body and add a row" the recommended shape. A grid that does want its own body in one of
  those states turns that state off where it is configured (`fallbacks={{ loading: false }}`) and
  reads the state inside `children`. Virtualization is the exception and has no opt-out: it
  positions rows itself, so it owns the body, and `children` on a virtualized grid are ignored with
  a development warning.

  One more behaviour worth stating: a cell whose `children` are a **static** node
  now opts out of cell-editing entirely — no double-click-to-edit, no editor. It could not show one
  anyway, and letting it into the edit path made it take the edit state invisibly. The
  render-function form is unaffected: it receives the editor as `content` and decides where to put
  it.

  Fixes `cellClassName` while there: it was resolved in two of the four places a `<td>` is rendered,
  so a column's class never reached a system column and vanished from a cell for as long as it stayed
  open for editing.

- c5dcdc5: The data-grid moves to TanStack Table v9, and **you now compose the feature set**.

  This is a breaking release across the whole grid. It is `minor` because the packages are `0.x`;
  `major` is reserved for the deliberate 1.0 cut and is not what this is.

  ## `features` is required

  ```ts
  import {
  	columnPinningFeature,
  	columnSizingFeature,
  	columnVisibilityFeature,
  	createSortedRowModel,
  	rowSortingFeature,
  	tableFeatures,
  } from '@ez-kit/data-grid-core/features'

  // The first three are mandatory — see below. Add what this grid actually does after them.
  const features = tableFeatures({
  	columnVisibilityFeature,
  	columnPinningFeature,
  	columnSizingFeature,
  	rowSortingFeature,
  	sortedRowModel: createSortedRowModel(),
  })

  const table = useDataGrid({ features, data, columns, sorting: true })
  ```

  `@ez-kit/data-grid-core/features` is a new entry point and the single import path for the stock
  TanStack features, the row-model factories, the `filterFns` / `sortFns` / `aggregationFns`
  registries and the grid's own seven features, which are now real v9 plugins under upstream's naming
  register (`editingFeature`, `creatingFeature`, `deletingFeature`, `draftFeature`, `loadingFeature`,
  `infiniteFeature`, `rowOrderingFeature`). `@tanstack/table-core` stays our dependency rather than
  becoming your peer. `allDataGridFeatures` is the all-in set, for prototypes and examples, and it
  lives on **`@ez-kit/data-grid-core/features/all`** — see below.

  **Three features are structural, whatever else you register:** `columnVisibilityFeature`,
  `columnPinningFeature` and `columnSizingFeature`. The shell lays out a column grid, so it needs
  visibility, pin groups and widths to lay one out with; omitting any of them is a **render-time
  `TypeError`**, not a silent no-op, and the development-mode warning below says nothing about it.
  Open every set with those three. Every other feature is genuinely optional — leave out
  `rowSortingFeature` and you get a grid that does not sort.

  **Composing a set governs two things: behaviour, and your bundle.** An unregistered feature
  contributes no state slice, no API and no work at runtime — and it is not in what you ship.
  Measured against the built entry, unminified: importing `tableFeatures` alone costs **994** bytes,
  `rowSortingFeature` **998**, a sorting-only set **1 035**, and `editingFeature` **17 163**, which is
  what a feature with a real implementation behind it weighs. A grid pays for what it registers.

  **`allDataGridFeatures` moved to `@ez-kit/data-grid-core/features/all`.** A breaking import-path
  change, and the reason the numbers above are what they are: as a top-level
  `tableFeatures({ …stockFeatures, … })` call on the main entry it was not something a bundler could
  drop — an object spread may run getters — so it retained every operand and each of those imports
  cost ~46 kB instead. On its own subpath, reaching the all-in set is a choice. `tableFeatures` and
  every individual feature stay exactly where they were; only this one name moved.

  `features` has **no default**, deliberately: the only possible default is the all-in set, which is
  what everyone who never thought about it would then ship. A `defaults` layer — `createDataGrid`'s
  `defaults`, or a `DataGridOptionsProvider` — may state a set for everything below it, where it is
  optional; the instance config still names one.

  **Registering a feature does not switch it on, and configuring one does not register it.**
  `features` is compile time (what exists), the config is runtime (whether this grid uses it), so a
  wide shared grid definition still works at a dozen call sites with half of it off. `sorting: false`
  beside a registered `rowSortingFeature` is correct and intended.

  **Configuring a feature you did not register is _not_ a compile error.** It type-checks clean and
  produces a grid with no state slice, no API and no behaviour for that option — a silent no-op. The
  only thing that reports it is a development-mode warning naming the missing feature. An earlier
  plan for this release promised a compile-time gate here; it is **not delivered**, and that is
  stated rather than quietly dropped, because the gate costs the named `TS2561` diagnostic the
  warning catalogue is built around. It is a separate piece of work.

  ## The table's state API

  `table.getState()` and `table.setState(...)` are **gone**, along with `subscribe`, `getSnapshot`,
  `getInitialSnapshot`, `notifyStateSubscribers` and `syncControlledState`. The hand-written store
  behind them is gone with them. State lives in v9's atoms:
  - `table.store.state` — the current whole state; `table.store.subscribe(fn)` to follow it;
  - `table.atoms.<slice>.get()` — one slice;
  - `table.initialState` — the state as of construction, resolved once and never reassigned;
  - the setters a registered feature installs (`table.setSorting(...)`, …) for writes.

  `onStateChange` is unchanged and is still how you mirror state into your own store.

  `columnSizingInfo` — v8's transient mid-drag slice — is `columnResizing` in `TableState`, so a
  `state` / `initialState` / `onStateChange` reader keyed on the old name no longer matches. The
  persisted slice you would deep-link is still `columnSizing`.

  ## Renamed and re-shaped exports
  - **`VisibilityState` is `ColumnVisibilityState`** on `@ez-kit/data-grid-react`'s entry point.
    v9's own name for the type. No alias is re-exported for the old one — that would be our
    invention rather than a name TanStack still has. One word at your import.
  - **`ReactSelectionConfig` and `ReactExpandingConfig` gained a leading `TFeatures` type
    parameter**, following `SelectionConfig` / `ExpandingConfig`. A break for anyone who named
    either. `ReactRowActionsConfig` is unaffected.
  - **`DataTable` from `@ez-kit/data-grid-react` is the React table**, not core's: its `grid` is
    `ResolvedGridOptions` and it declares `gridContext`. The explicit re-export shadows the core
    name, so an annotation written against this entry point now describes the table you actually
    hold.
  - **`ResolvedGridOptions` gained `pagination.enabled`, plus `rowActions`, `direction` and
    `pinning.rowConfig`** — the members that left the TanStack options bag when v9 removed
    `TableOptionsResolved`. Reading any of those off `table.options` now yields `undefined`,
    silently; read them from the resolved grid options instead.

  ## New on `@ez-kit/data-grid-core`'s public entry

  `createTableOptions(config)` resolves a config into v9 options **without constructing anything**,
  so a framework adapter can hand them to its own constructor — this is what `useDataGrid` does, and
  why a React table is not built by calling `createTable` inside a hook. `createAppliedEmitter` and
  `createDraftAtoms` come with it: an adapter using `useTable` has to redo what `createTable` does
  after construction, and projecting `onStateChange` through the applied snapshot is one of those
  jobs — without it an adapter would either re-implement the projection or drop deferral from
  `onStateChange` in React only. `GridOptions`, `StateHandlerTable`, `FormColumnMeta` and
  `TableFeatures` are exported as the types those signatures name.

  ## Behaviour changes
  - **A controlled write to a deferred axis no longer lands.** With `draft` on, passing
    `state.sorting` (or `columnFilters`, or `globalFilter`) used to overwrite the draft while it was
    clean. It no longer does, clean or dirty. This is forced by v9's atom precedence — an externally
    owned atom beats `options.state` outright — and it is what stops a controlled consumer mirroring
    the last applied query back over what the user is composing.
  - **`deleting: true` now says what it does.** Written as a bare `true` with no `onDelete`, it did
    nothing at all: no actions column, no button, no error. A write feature has no defaults — the
    grid cannot invent a deletion — so the handler still decides whether the feature is on, but a
    development-mode warning now names the option and the handler it wants. Generic over `creating`,
    `editing` and `deleting`; every other handler-less spelling stays silent on purpose, because an
    object in a defaults layer is a description of how a write should look, not a request for one.
  - **Column reordering by keyboard works under RTL.** The header cell resolved the grid's direction
    from `columnResizeDirection`, an option only written when resizing is on, so on a default grid
    both shortcuts moved columns the wrong way. It reads the grid's own `direction` now. Pre-existing
    under v8, found by the port.
  - **A plain TanStack table in the same project is no longer polluted.** The grid declared its state
    slices by augmenting `TableState` globally, so any `@tanstack/table-core` table in your codebase
    had `state.editing` declared and lying. Each feature now declares itself under its own key, and
    the declarations reach you only through `@ez-kit/data-grid-core/features`.

  `@tanstack/table-core` is `^9.2.4`, and `@ez-kit/data-grid-react` now depends on
  `@tanstack/react-table` for `useTable`.

### Patch Changes

- Updated dependencies [c5dcdc5]
- Updated dependencies [c5dcdc5]
  - @ez-kit/data-grid-core@0.7.0

## 0.7.0

### Minor Changes

- fa3470d: data-grid: offer column reordering from the Columns toggle

  `ordering: { column: { visibilityMenu: true } }` turns the toolbar's Columns toggle into a column
  panel: each row keeps its visibility checkbox and gains the same two one-step moves the header
  menu offers. Opt-in and off by default — that control is a visibility control in every grid
  written so far.

  Turning it on widens the list to **every** non-system column, so that it reads as the column order
  itself. A column locked with `visibility: false` is listed with its checkbox disabled; it can still
  be moved, and nothing is offered that could hide it. A step in the panel lands on the row next to
  it, hidden rows included, rather than passing over hidden columns the way the header's step does:
  both are the same rule — a step moves a column past what the user can see — read from two
  surfaces.

  `canMoveColumn` and `moveColumn` take that as a new optional `ColumnMoveScope` argument, defaulting
  to `'visible'`, so existing callers are unchanged. `VisibilityColumnItem` gains `canHide` and an
  optional `ordering` pair, and `messages.visibility` gains `moveStart` / `moveEnd`.

- f5f9ca8: Build the data-grid packages as multiple entry points, so a consumer stops paying for features it
  does not use.

  Every package shipped as a single `tsup src/index.ts` bundle, and a consumer's bundler shakes
  nothing out of one pre-bundled file. Measured with esbuild (minified, gzipped, peers external):
  importing the `PAGE_GAP` constant from `@ez-kit/data-grid-react` cost 54 857 bytes, against 54 873
  for the whole `DataGrid` — 16 bytes apart. Three plausible causes were measured and ruled out: the
  28 `DataGrid.X = …` compound assignments (273 bytes), the `export * from '@ez-kit/data-grid-core'`
  star (2.5 kB), and the top-level `createContext` calls (nothing). Giving a module its own entry is
  what worked.

  `@ez-kit/data-grid-react` gains `./state`, `./cell-types`, `./contract`, `./kit` and `./menu`;
  `@ez-kit/data-grid-heroui` gains one entry per feature group — `./core`, `./filtering`,
  `./pagination`, `./sorting`, `./editing`, `./deleting`, `./selection`, `./draft`, `./row-actions`,
  `./resizing`, `./visibility`, `./fallbacks`, `./infinite`, `./expanding` — plus `./cell-types` and
  one entry per cell type under it (`./cell-types/text`, `./cell-types/date`, …). Each feature group
  exports a `<group>Components` const annotated with its tier type from `./contract`, so a kit's set
  can be composed through `createDataGrid` with groups left out.

  The per-type entries are there because the barrel alone did not help: imported from it,
  `textCellType` and `dateCellType` cost 79 863 and 79 860 bytes gzipped in the shadcn kit — three
  bytes apart, one indivisible unit. Through their own entries, in heroui, text is 25 356 and date
  94 710, the difference being the date picker that a grid without a date column no longer ships.

  `./kit` is the one that made the kit split pay off. Nearly every block in both kits imported
  `useGridMessages` from the package root, which anchored all ~187 kB of it into any bundle reaching
  that block — a kit's `textCellType` alone bundled to ~200 kB. Those blocks now import the runtime
  primitives they call from `./kit` (~3.7 kB) and their types from the root, where type imports are
  erased and cost nothing.

  Each kit also exports `allComponents` — every group in one object, for a grid that wants the
  factory without the trimming. It is the aggregate equivalent of the existing `cellTypes` barrel,
  and like TanStack's own `stockFeatures` it is documented as the convenient option rather than the
  cheap one: naming it reaches every group.

  Nothing is removed or renamed. `.` still exports the whole surface, `DataGrid` still arrives with
  every component and every cell type registered, and an existing import keeps resolving to the same
  value with the same type — the subpaths are an option, not a migration.
  `apps/docs/test/tree-shaking.test.ts` now records, per entry, the complete set of entry points it
  may reach, so a regression fails there rather than in someone's bundle.

- 4f772fe: Add `context` — a typed bag of application and kit values carried alongside a grid and readable
  from any component it renders, with `useGridContext()`.

  The option travels the existing three option layers (kit factory < provider < instance) and merges
  like every other one, so a kit can state its own settings once at the factory while an application
  refines a single key at one call site. Members are declared by declaration merging on the exported
  `GridContext` interface, which ships empty — a grid that never sets `context` is unchanged.

  Reads are subscriptions: `useGridContext()` returns the whole object, and
  `useGridContext((c) => c.some.value)` re-renders only when that value changes, which is what makes
  it usable from a cell renderer.

### Patch Changes

- Updated dependencies [fa3470d]
  - @ez-kit/data-grid-core@0.6.0

## 0.6.0

### Minor Changes

- f41b16d: feat: `layout.classNames` for the grid shell's two boxes

  The wrapper and the scrollport are the only elements this package renders itself, and until now
  the only way to class them was a stylesheet rule on their `data-slot` — which a kit can write (the
  shadcn kit frames the grid exactly that way), but which necessarily applies to every grid at once.
  `layout.classNames.wrapper` / `layout.classNames.scroll` add the per-grid channel: a kit states its
  frame once through `createDataGrid({ defaults })`, and a single grid adds to it from the call site.

  Classes **accumulate** across layers rather than replace, which is the one option that behaves that
  way — a kit frame and an app addition are both wanted, and neither layer can restate what it did
  not write. Nothing de-conflicts them; this package knows nothing about Tailwind, so a consumer that
  needs `border-0` to beat `border` runs its own value through `cn()` first.

  Class only: positioning, overflow and the height custom properties stay in
  `@ez-kit/data-grid-react/styles.css`, and the look stays with the kit.

- f41b16d: feat: the grid shell's wrapper and scrollport are slots, and `ref` declares the scroller

  `core.TableWrapper` and `core.TableScroll` let a kit render the shell's two boxes itself. They are
  **optional** — a kit that registers neither gets the plain `div`s as before — through a new
  `FEATURE_OPTIONAL_COMPONENTS` tier that stays out of `ComponentsFor`, so `FullGridComponents` is
  unchanged and an external kit that wrote `satisfies FullGridComponents` keeps compiling with no
  change in rendering.

  The contract is: spread every prop you receive, and land `ref` on the element that actually
  scrolls. That `ref` is the declaration the package needed — it is what the pin shadows read, what
  infinite scroll measures, what the virtualizer drives, and what gets stamped `data-scrollport`.

  It replaces DOM sniffing. `resolveScrollElement`, `resolveVerticalScrollElement` and a
  `getComputedStyle` overflow probe are gone: they existed because the shared `div` stayed the
  scrollport no matter what a kit nested inside it.

  **`@ez-kit/data-grid-heroui` changes its DOM.** `Table.Root` and `Table.ScrollContainer` moved up
  into the `TableScroll` slot, so the container that really scrolls now carries
  `data-slot='table-scroll'` and owns both axes directly. Consequences for anyone styling this kit:
  `data-slot='table'` is now on the real `<table>` rather than on HeroUI's root, which takes
  `data-slot='table-root'`, and `data-slot='table-scroll-container'` is gone. ~65 lines of this
  kit's stylesheet — three rules that neutralized one box to hand the axes to the other, in opposite
  directions depending on the mode — went with the arrangement that needed them, along with the
  cause of #103 and #105.

### Patch Changes

- f41b16d: fix: factory `defaults` now reach the inline `<DataGrid data columns />` too

  `createDataGrid({ defaults })` bound its option layer to the returned `useDataGrid` only, so a
  kit's defaults — a translated `messages` dictionary, most visibly — applied to
  `<DataGrid table={useDataGrid(…)} />` but not to the uncontrolled form, which runs the hook
  inside the component where no argument can reach it. The bound `DataGrid` now publishes the
  factory layer to its subtree and the hook picks it up. Precedence is unchanged: factory
  `defaults` < `DataGridOptionsProvider` < the grid's own props.

  Note this changes runtime behaviour for a kit that ships `defaults`: options that previously
  only reached grids built with the kit's `useDataGrid` now also reach inline ones. Neither kit in
  this repo passes `defaults`, so nothing here moves. The layer stops at the grid it configures — a
  grid nested among another grid's children no longer sees it.

## 0.5.0

### Minor Changes

- 864da28: `betweenOperator.variant` is removed, `betweenOperator` is number-only, and date presets moved up to
  the column's `filtering.presets`, where they serve every date operator rather than only `between`.

  `between` is one operator, so nothing in its config should say how the control looks — that is the
  kit's business:
  - **Number columns** — `betweenOperator: { slider?: boolean; min?: number; max?: number }`. The
    slider needs a bounded domain: `slider: true` without both bounds falls back to two number fields
    and warns in development, where it used to invent a `0..100` range.
  - **Date columns** — one range control in every kit (a trigger showing the committed range, opening a
    two-month range calendar), and `filtering: { presets: true }` for the presets.

  Presets are no longer a `between` thing. A preset fills the current operator's value, and the two
  kinds fill different shapes: a `DateRangePreset` (`getRange`) fills `between`, a `DateValuePreset`
  (`getDate`) fills `equals`, `lessThan`, `greaterThan` and the rest. The control offers only the kind
  the current operator can take — a range has no single date to mean, so bending one into a date would
  turn "the last week" into "on last Tuesday". Built-in single dates: Today, Yesterday, A week ago,
  A month ago, Start of month.

  A column's filter can also be cleared from the filter row now: a clear button sits beside the
  control whenever the column has a value. A text or number filter could always be emptied by hand,
  but a date picker and a multi-select could not — the filter could be changed and never taken off,
  which on a narrow range left the grid empty with no way out of it in the UI unless the table also
  showed the active-filter chips. It renders through the kit's existing `ClearFiltersButton`, which
  now serves both the toolbar's clear-all and one column.

  The preset menu now renders through the kit's `core.Menu`, which gains a `filter` variant plus
  optional `triggerLabel` / `triggerIcon`; `GridMenuIcon` gains `calendar`. A kit that implements the
  component contract has to render that variant.

  Migration:
  - `variant: 'slider'` → `slider: true` (add `min` / `max` if they were missing)
  - `variant: 'inputs'` / `variant: 'calendar'` on a date column → remove the option
  - `operators: { betweenOperator: { presets } }` → `filtering: { presets }`, one level up
  - the `BetweenInputVariant` export is gone; `BetweenInputProps` no longer takes `presets` /
    `onPresetSelect`, and `localizeDateRangePresets` is now `localizeDatePresets`

- 864da28: Date filter presets now sit behind one menu trigger instead of a chip per preset. The filter also
  renders inline in a column header, where six wrapped chips took the height of the whole header row
  with them.

  The trigger names the preset the current value came from — computed from the value rather than
  remembered from the last click, so one restored from a deep link is recognised and an edited one
  stops being named. `messages.filtering.presets` labels the menu.

### Patch Changes

- f12aac9: Make the React 18 support these packages already declared actually hold, and correct the one place
  where it could not.

  The packages have advertised `react: ">=18.0.0"` while the source used two spellings React 19
  introduced: the `<Context value>` JSX shorthand, and `ref` as a plain prop on a function component.
  Both fail silently on React 18 — the shorthand renders a context object as an element, and a
  stripped `ref` leaves the shared layer measuring nothing, so the sticky header published no height
  and pinned rows stacked on one another. Providers are now written as `<Context.Provider>`, and
  every component the layer hands a ref to (`DataGrid.Row`, the kits' `Thead` / `Tr`, shadcn's
  `Button` and `ComboboxChips`) forwards it with `forwardRef`.

  `DataGrid.Row` is consequently a `forwardRef` component rather than a plain function. It is used
  and typed exactly as before — `ref` stays part of `DataGridRowProps`, and the generic
  (`<DataGrid.Row<Order>>`) still applies — but code that inspected it as a value, rather than
  rendering it, now sees an exotic component object instead of a function.

  `@ez-kit/data-grid-heroui` and `@ez-kit/form-heroui` narrow their `react` / `react-dom` peer range
  to `>=19.0.0`. Their own peer `@heroui/react@3` requires `react: ">=19.0.0"`, so the `>=18` these
  kits advertised was never installable; the range now says what upstream already enforced.

- Updated dependencies [864da28]
- Updated dependencies [864da28]
  - @ez-kit/data-grid-core@0.5.0

## 0.4.0

### Minor Changes

- a85577e: Add row reordering. `ordering: { row: true }` puts Move up / Move down in a row's action menu and answers `Alt+ArrowUp` / `Alt+ArrowDown`; the grid keeps the order and renders it. Supply `ordering: { row: { onChange } }` to own the order yourself — the grid then stores nothing and reports one `RowMove` per step. A bare `ordering: true` still means columns only.
- 9a95f22: Move `Modal` into the `core` component group, and forward refs to `Th` and `Button`

  `Modal` was registered under `editing`, but nothing about it is editing-specific — `open` /
  `onClose` / `title` / `children` / `onSave` / `onCancel` is what any grid dialog needs. It now
  sits in `core`, beside the other primitives, so a feature that wants a dialog reaches for it
  instead of registering a shell of its own. A kit registers it as `core: { …, Modal }`; kits that
  implemented only the `editing` tier need the one-line move.

  `ThProps` and `ButtonProps` now carry `RefAttributes`, as `TheadProps` and `TrProps` already did.
  A header is the element a pointer drag reorders a column by, and a drag handle is a button held
  the same way — both are handed to a drag library through a ref, which these two props types had
  no channel for. A kit that does not forward the ref still renders and still typechecks; the
  affordance just never attaches.

### Patch Changes

- Updated dependencies [a85577e]
  - @ez-kit/data-grid-core@0.4.0

## 0.3.0

### Minor Changes

- 71a834f: Rename an action entry's `onSelect` to `onAction`, and let an entry bring its own markup.

  `rowActions.actions` / `selection.bar.actions` entries (and the `GridMenuItem` model kits render) now carry `onAction`. The same entry is a button in the selection bar and a menu entry under row actions, where it is chosen with Enter, Space or typeahead and no click happens — and React already gives `onSelect` to the DOM text-selection event, which is why both kits' menus call the one they mean `onAction`.

  `ActionItem` also gained a second form: `{ id, component }` hands the entry over whole. The described form stays the one to reach for — it is what buys the kit's glyph, danger colour, disabled state and menu semantics — but an entry that shape cannot express (a picker, a split button, a counter) is no longer forced out into the bar's `start` / `end` slots. In the selection bar `component` replaces the entry's button; in a row-actions menu, which is a collection, it fills a menu entry the kit still wraps so keyboard navigation keeps working.

- 71a834f: `select` and `badge` items take an `icon` — any element the kit draws before the label
  (`{ value: 'done', label: 'Done', icon: <CircleCheck /> }`). It is the consumer's own element, not a
  name from a set the grid owns, so the glyph comes from whatever icon library the application
  already uses; core types it as `unknown` because core renders nothing and must not name a
  framework's node type.

  The same items feed the column's filter list, so one item states the icon once and the cell, the
  select and the faceted filter all draw it. Status/priority columns of the kind every issue tracker
  has no longer need a custom `cell.component`.

- 71a834f: fix(data-grid): stop `editing.mode: 'cell'` from drawing a row-edit affordance

  The row actions column offered its Edit pencil in cell mode, where it called the row flow and
  opened no cell at all — the only visible effect was the column swapping itself for a Save /
  Cancel pair that committed a form nobody filled in. Cell mode now adds neither: with nothing
  else switched on, the actions column no longer appears.

  The keyboard replaces them, since a cell edit has no buttons of its own: the opened cell takes the
  focus, **Enter** commits it and **Escape** abandons it. Previously blur was the only way out, and
  blur commits, so a mis-typed value could not be abandoned at all.

  Leaving the cell is now what commits, and it is read from the pointer and from focus landing
  elsewhere rather than from the input's `blur`. React-aria's grid moves focus from the input to the
  cell on pointer-down, so a blur fired _inside_ the cell before a press completed: a boolean column's
  switch committed and closed without ever toggling.

- 71a834f: Column reordering: `ordering`.

  ```tsx
  <DataGrid
  	data={data}
  	columns={columns}
  	ordering
  />
  ```

  Grouped per axis like `pinning`, because reordering rows is a different feature over a different
  slice: `ordering.column` is the one that exists today, and `ordering: true` means "every axis this
  grid supports". A row axis could only ever arrive with a handler of its own — the grid does not own
  the data — so a grid written today cannot silently gain row dragging in a later minor.

  The header menu grows a _Move left_ / _Move right_ pair, always listed and disabled at the ends so
  the menu does not rearrange itself under the pointer, and `Alt+ArrowLeft` / `Alt+ArrowRight` move
  the focused column without reopening it (shadcn kit for now — HeroUI's React Aria collection
  replaces the handler the grid puts on the column header).

  A step swaps the column with its **visible** neighbour, so a hidden column keeps its place and
  comes back to it. Moves stay inside the pin band and inside the header group: crossing a band would
  read as a pin, and leaving a group would split its parent header. System columns and
  `ordering: false` columns do not move and cannot be stepped over. `onChange` reports the complete
  order — a partial `columnOrder` reads to TanStack as "these first, then the rest as declared".

  `columnOrder` joins the persisted view state, beside `columnVisibility` and `columnPinning`.

  Also fixed, and the reason the feature is worth having at all: the header, the body and the table
  shell never subscribed to `columnOrder`, so a programmatic `setColumnOrder` changed the state and
  repainted nothing.

- 71a834f: fix(data-grid): give an inline creating row somewhere to put its save / cancel

  Those two buttons render in the `__actions__` column, which was mounted only for `editing`,
  `deleting`, row `pinning` or custom row actions. A grid whose only row-level feature was `creating`
  therefore opened a draft row that could never be committed — the flow worked solely alongside a
  second feature that happened to bring the column with it.

  Where the pair goes now depends on whether that column exists for its own reasons:
  - It does (`editing` / `deleting` / row `pinning` / `rowActions.actions`) — the pair renders there,
    as before, and the column reserves the same width an inline editing row does.
  - `creating.mode: 'pin-row'` — the column is mounted for it. The pinned draft row is permanent, so
    the cell always holds its save button.
  - `creating.mode: 'row'` alone — **no** column. It would stand empty until someone pressed the
    create trigger, and mounting it on open would take its fixed width off the `1fr` tracks, jumping
    every column on each open and again on each close. The toolbar's create trigger becomes the
    Save / Cancel pair instead, which reflows nothing and sits right above the draft row.

  `creating.mode: 'modal'` keeps its own dialog footer and mounts no column, as before — and its
  create trigger stays a trigger, since swapping it would show a second Cancel / Save pair behind the
  open dialog.

  The draft row now also answers to **Enter** (commit) and **Escape** (abandon), the pair a cell edit
  already took — so the buttons are never the only way to finish the row. A pinned draft row ignores
  Escape: it has no closed state to return to.

- 71a834f: fix(data-grid): give a create form the same inputs an edit form gets

  The shared `text`, `number` and `boolean` cell types registered `creating` with the very same
  component as `editing`. Redundant on its own — a create form already resolves `creating ?? editing`
  — but a UI kit spreads those base types and overrides only `editing`, so the inherited `creating`
  kept winning in create mode. The three most common columns therefore rendered the DI primitives in
  a draft row or create modal while the edit row rendered the kit's own field: on HeroUI a bare
  `<input>` instead of `TextField`, a plain checkbox instead of the `Switch`. The slot is gone from
  all three; kits register `editing` and both forms use it.

  The HeroUI kit also stretches an input rendered directly into a cell — the fallback for a column
  with no `cell.type`, in an editing cell or the creating row. Outside HeroUI's `TextField` an
  `<input>` keeps its intrinsic ~180px width, which under-fills a wide column and, since cells do
  not clip, spills over the neighbouring one.

- 71a834f: data-grid: one name for the element that scrolls — `data-scrollport`

  Each kit builds its scrollport differently: shadcn scrolls the shared `table-scroll` div,
  HeroUI its own nested `table-scroll-container`, a virtualized grid a third element again — and
  the horizontal and vertical scrollports are not always the same element. Nothing named the
  winner, so CSS, tests and consumers had to guess per kit, and the obvious guess is wrong:
  shadcn's `table-container` reports overflowing metrics while its computed `overflow` is
  `visible`, so it scrolls nothing.

  The react layer already resolves both axes — for pin shadows and for infinite-scroll edge
  detection — and now stamps what it resolved: `data-scrollport="x"`, `"y"`, or `"x y"` when one
  element owns both. Select with `[data-scrollport~='x']`. Existing `data-slot` names are
  unchanged.

- 71a834f: data-grid: a selected row says so, and the selection bar has one name

  **`data-row-selected="true"` on a selected row.** Nothing marked selection on the `<tr>`, so a
  selected row was indistinguishable from any other in the DOM — and invisible on screen: the
  shadcn primitive's `data-[state=selected]:bg-muted` had no attribute to match, so picking a row
  changed nothing but the checkbox. Both kits' stylesheets now paint `[data-row-selected='true']`,
  pinned cells included.

  The row derives the flag through `row.getIsSelected()` (a parent counts as selected through its
  children) behind a boolean selector, so only the row whose selectedness flipped re-renders —
  the body still does not subscribe to `rowSelection`.

  The name avoids `data-selected` deliberately: React Aria's `Row` writes that attribute itself,
  as a literal after spreading incoming props, from a selection manager the grid does not drive —
  so anything passed down is erased in any RAC-based kit, heroui included.

  **`data-slot="selection-bar"` in both kits.** heroui's floating variant delegated to its generic
  `ActionBar` and came out as `data-slot="action-bar"`, while shadcn — and heroui's own inline
  variant — emitted `selection-bar`. The floating bar now carries the same name, with
  `data-state="open"` telling whether it is up (shadcn keeps it mounted and faded; heroui
  unmounts it). The inner `action-bar-*` parts keep their names.

- 71a834f: Place the filter panel, and place one column's filter anywhere.

  `filtering.panel` takes `'above'` (the default — its own strip between the toolbar and the table) or
  `'toolbar'`, which mounts the panel's chips in the toolbar's leading slot: the faceted-toolbar
  layout, from config alone. The scalar is the placement, as with `filtering.chips`.

  `<DataGrid.ColumnFilter columnId='status' />` renders a single column's chip — the same control,
  operator select and popover the panel builds — wherever a layout wants it, with a render-prop over
  the same per-column shape. Until now the only way to reach one column's control was to take
  `<FilterPanel>`'s whole column list and filter it down to one.

- 71a834f: Every user-facing string the grid renders now comes from one dictionary, and `messages` replaces
  any part of it.

  Before this there was no point at which a consumer could change a single word: the text was
  hardcoded across the react package and both kits — visible labels, `placeholder`s, the operator
  labels, and 23 `aria-label`s. A non-English app shipped a grid whose screen-reader text stayed in
  another language than its UI, which is the half of the problem nobody sees until it matters.

  ```tsx
  <DataGrid
  	data={data}
  	columns={columns}
  	messages={{ pagination: { rowsPerPage: 'Строк на странице' } }}
  />
  ```

  - `GridMessages` is nested by feature, the way the config is: `messages.pagination.*`,
    `messages.filtering.*`, `messages.operators.date.*`. `defaultMessages` is the English default and
    the only place a string is written.
  - Overrides merge **per entry**, through the three existing option layers — set a locale once on
    `DataGridOptionsProvider`, override one string on a single grid.
  - Entries whose text depends on the render take a typed context and return a string
    (`filtering.placeholder({ columnId })`, `selection.count({ count })`, `draft.sorts({ count })`),
    so a plural rule is `Intl.PluralRules` in your own function rather than something the grid
    guesses.
  - Both kits read the dictionary through the new `useGridMessages()`, which falls back to
    `defaultMessages` outside a `<DataGrid>` rather than throwing.
  - An ESLint rule fails the build on any new user-facing literal in the react package or either
    kit's `blocks/`, so the dictionary cannot quietly go stale.

  Ships **English only** — no bundled locales while the key set is still settling.

  **Breaking:**
  - `buildPaginationLabel(label, model)` and `buildColumnMenuSections(header, capabilities)` take the
    relevant dictionary group as a final argument: `buildPaginationLabel(label, model, messages.pagination)`,
    `buildColumnMenuSections(header, capabilities, messages.columnMenu)`. Both are exported for kits
    that re-render the label or the menu themselves.
  - `DATA_GRID_DEFAULTS.globalFiltering.placeholder` is gone — the default lives at
    `messages.globalFiltering.placeholder`, where it can be replaced. The `globalFiltering.placeholder`
    option is unchanged.

- 71a834f: **Breaking.** Split the pagination footer's presentation into the three axes it always had.
  `pagination.variant` is gone, and with it the exported `PaginationVariant`. It conflated two
  independent decisions — which controls render and what the label says — into one three-value
  enum whose members named neither: `numbered` meant page links, `compact` meant edge jumps (the
  _most_ controls, under a name promising the fewest), and `simple` meant nothing at all. The
  fourth combination, page links **with** edge jumps, was unreachable, and the label form could
  not be chosen at all: it was derived from the variant.

  The footer is now configured by what it actually renders:

  | was                   | now                                            |
  | --------------------- | ---------------------------------------------- |
  | `variant: 'numbered'` | the default — nothing to write                 |
  | `variant: 'simple'`   | `{ links: false }`                             |
  | `variant: 'compact'`  | `{ links: false, edges: true, label: 'page' }` |
  - `pagination.links` (default `true`) — a link per page beside prev/next, windowed by
    `siblings` / `boundaries` as before, and still dropped when the page count is unknown.
  - `pagination.edges` (default `false`) — jump-to-first / jump-to-last buttons.
  - `pagination.label` now also takes the two built-in forms by name: `'range'` (the default,
    `1–10 of 50`) and `'page'` (`Page 2 of 5`), beside the `false` and renderer forms it already
    accepted. `'range'` still falls back to the page counter when the grid cannot be trusted to
    know the total — that rule is now a property of the label alone, not of a variant.

  `PaginationProps` follows: kits receive `links` / `edges` instead of `variant`, and both mark
  their footer with `data-links` / `data-edges` rather than `data-variant`. `buildPaginationLabel`
  takes the form as its first argument (`buildPaginationLabel('range', model)`), and the model it
  and a `pagination.label` renderer receive — now exported as `PaginationLabelModel`, replacing
  `PaginationLabelInput` — no longer carries `variant`: a renderer decides its own wording.

  Also in this change, from the work that preceded it: the label is resolved once in
  `<DataGrid.Pagination>` and handed to kits as `PaginationProps.label`, so a kit deriving its own
  label can no longer ignore `pagination.label`; both kits lay the footer out the same way (label
  at the leading edge, page controls at the trailing one), and in heroui the label moved into the
  `Pagination.Summary` slot meant for it.

- 71a834f: Say where the page-size selector goes: `pagination.pageSizer` replaces `pagination.toolbar`, taking
  `true` / `'toolbar'` / `'footer'` / `{ placement }`. `'footer'` mounts the control in the pagination
  row, to the leading edge with the page controls at the trailing one — the layout most shadcn-style
  tables use. The default is unchanged (`'toolbar'`, mounted as soon as `pagination.items` is set), and
  so is `false`, which mounts nothing while leaving `items` for a hand-placed `<DataGrid.PageSizer />`.

  The option is named for the control rather than for a container because it now has two homes:
  `toolbar: true, placement: 'footer'` would be a config contradicting itself. The features whose
  control can only live in the toolbar keep the `toolbar` flag. The resolved option follows suit —
  `grid.pagination.pageSizer` is `{ placement } | undefined` instead of a boolean.

- 71a834f: data-grid: lay the column grid out in the order the cells are rendered in

  Pinning a second column to one edge left a gap between it and the column already
  pinned there, with the scrolling body visible through it.

  The row's `grid-template-columns` was built from `table.getVisibleLeafColumns()`,
  which — despite the name — is `getAllLeafColumns().filter(visible)`: the
  **declaration** order, with pinning ignored. Every rendered row and header group is
  `[...left, ...centre, ...right]` instead. The two agree only while the pinned
  columns sit at the declaration order's own extremes, which is the default (selection
  first, actions last) and is why this went unnoticed. Pin anything else and the cells
  land in the wrong tracks, take a neighbour's width, and the sticky offsets — which
  are computed per pin group, so in visual order — miss by the difference between the
  two declared widths.

  The new `getVisualLeafColumns(table)` export returns the visual order, and the grid
  template, the creating row and the HeroUI row-header lookup all read it.

- 71a834f: Replace `rowActions.variant` with `rowActions.placement`, and let a custom row action be an inline button.

  One word at two levels instead of two words for one question. `rowActions.placement: 'inline' | 'menu'` is what `variant` was — where the built-in edit / delete pair lives — and an entry of `rowActions.actions` now carries the same `placement` for itself. `placement` names the container a control sits in, which is what this option always meant and what `filtering.panel.placement` and `pagination.pageSizer.placement` already say.

  Custom entries were menu-only, so `variant: 'inline'` governed the built-ins and quietly did nothing for the actions an application contributed — the same `ActionItem` that is a button in the selection bar could never be one in a row. An entry that should sit beside Edit and Delete now asks for it with `placement: 'inline'`, which makes its `icon` required at the type level (an icon button with no icon is a blank square) and is never implicit: an entry defaults to the menu whatever the column's placement is.

  The grid stops auto-sizing the actions column once entries are promoted this way, and says so: `actions` is a function of the row, so how many buttons a row renders is unknown when the column is built. Set `rowActions.column.width`; in development the cell reports the width it needs. An inline `{ id, component }` entry declares its own `width`, defaulting to one button and warning.

  An entry's `icon` is now the consumer's own element only — the built-in `GridMenuIcon` names (`'edit'`, `'delete'`, `'pin-top'`, …) are no longer accepted there. That vocabulary is semantic and each kit maps a name to the glyph it draws for _that grid affordance_, so lending `'delete'` to an application's Archive handed it the icon the kit means by the grid's own Delete.

  Entries also take `className`, applied to whatever the kit draws for them — the menu entry, the bar button, or the inline button.

- 71a834f: Rename `selection.bar.clear` to `onClear` and make it a notification. The bar now always resets the selection itself and then calls the handler, instead of handing the reset over to it — a handler that forgot to call `clearSelection()` silently broke the × button, and the distinction rested entirely on the option lacking an `on` prefix. `selectedRows` is still the set as it stood before the reset, which is the reason to reach for this over `selection.onChange`. To gate the clear itself, draw the bar with `<DataGrid.SelectionBar>` and its render args.
- 71a834f: data-grid: `selection.bar.actions` now takes the same action entries `rowActions.actions` does

  **Breaking.** The selection bar's `actions` was `ReactElement | ((args) => ReactElement)` — finished
  markup — while the per-row `rowActions.actions` was `(ctx) => RowActionItem[]` — data the kit
  renders. Offering the same action in both places meant rewriting a description as a hand-drawn
  button that never matched the kit's own Delete beside it.
  - `selection.bar.actions` is now `(args) => ActionItem[]`. An entry's `icon`, `destructive` and
    `disabled` are rendered by the kit, so an action written once looks right in the row menu and in
    the bar.
  - Core's `RowActionItem` is renamed `ActionItem` — it is contributed from two places now, and only
    one of them is a row. `rowActions.actions` is otherwise unchanged.
  - Arbitrary markup that is not an action moves to the new `start` / `end` slots of
    `<DataGrid.SelectionBar>`, mirroring `<DataGrid.Toolbar>`: the config carries data, the compound
    component carries markup. `children` still replaces the bar wholesale.
  - Kit `SelectionBarProps` gains `actions: GridMenuItem[]` (was `ReactElement`) plus `start` / `end`.

  Migration: `actions: <button onClick={onExport}>Export</button>` becomes
  `actions: ({ selectedRows }) => [{ id: 'export', label: 'Export', onSelect: () => onExport(selectedRows) }]`.

### Patch Changes

- 71a834f: fix(data-grid): space the fields of a create / edit modal

  The generated form stacked its fields as bare `<div>`s with nothing between them, so a label sat
  directly under the input above it and, where a column had a `description`, that description read
  as belonging to the next field. The shared layer now stamps `data-slot="auto-form"` on the form and
  `data-slot="auto-form-field"` on each field — attributes only, no styling — and both kits stack
  them with a gap.

- 71a834f: fix(data-grid): stop the delete confirmation from aborting the delete it just confirmed

  Confirming cleared the pending row, which closed the dialog, which fired the kit's close
  handler — the same one a dismissal uses — and that called `deleting.cancel()`, aborting the
  `AbortSignal` handed to the `onDelete` that had just started. Any handler that passed the
  signal to `fetch` saw its own request cancelled. The renderer now distinguishes a confirm-driven
  close from a dismissal.

- 71a834f: Make the expanded sub-content panel reachable in both kits.

  The panel row carried two defects that cancelled each other out of sight:
  - It rendered `<Tr data-expanded='true'>` without passing `data-slot`, so the kit's own default
    won (`data-slot="table-row"` / `table-cell"` under shadcn) and the panel became the one row in
    the body that `[data-slot="tr"]` did not match.
  - `data-expanded` is a name React Aria reserves on its rows and strips from whatever a kit passes,
    so under heroui the attribute never reached the DOM at all — and since **both** kits style the
    panel through `tr[data-expanded]`, the heroui panel has been rendering with none of its own
    styling: no block layout, no tinted background, no padding.

  The panel now emits `data-slot="tr"` / `data-slot="td"` like every other row and cell in the body,
  and is marked `data-expanded-row="true"`. Both stylesheets follow. This is the same trap that
  turned `data-selected` into `data-row-selected`, and the new name follows the creating draft row's
  `data-creating-row`.

  **Breaking for anyone styling or querying `tr[data-expanded]`** — which, under heroui, was never
  matching anything.

- 71a834f: Give the expanded sub-content panel the same `data-slot` as every other row.

  `ExpandedRow` rendered `<Tr data-expanded='true'>` without passing `data-slot`, so the kit's own
  default won — `data-slot="table-row"` and `data-slot="table-cell"` under shadcn — and the panel
  became the one row in the body that `[data-slot="tr"]` did not match. A kit stylesheet or a
  consumer's selector written against the documented contract skipped it silently.

  It now emits `data-slot="tr"` / `data-slot="td"` alongside `data-expanded="true"`, the way the
  creating draft row already did. It still carries no `data-row-id`: like that draft row, it is a
  row of the table and not a row of the data.

- 71a834f: data-grid: auto-mount the filter panel under `filtering.variant: 'panel'`

  `variant: 'panel'` was the one variant that did nothing on its own. It takes every
  filter control out of the header, and the default layout mounted no panel — so a
  grid that asked for the panel and did not hand-compose its children had no filter
  UI at all, silently. The other filtering surfaces (the chips strip, the Clear-all
  button) already auto-mount from their own config; this one now does too, between
  the toolbar and the table.

  Children remain the escape hatch for placing the panel elsewhere, and
  `<DataGrid.FilterPanel />` still renders nothing when the grid has no filtered row
  model or no filterable column.

- 71a834f: Three accessible names that the dictionary defines and the shadcn kit was not rendering. The
  heroui kit had all three, so the localization page's promise — one dictionary, every string,
  both kits — was only true of one of them.
  - The `<table>` now carries `messages.grid.label`. It is written in the shared React layer, where
    the key is documented as "accessible name of the table element", so any kit inherits it; the
    heroui adapter already set the same string on React Aria's grid.
  - The shadcn `Checkbox` adapter forwards `aria-label`. It dropped the prop, which left every
    selection checkbox — the select-all in the header included — with no accessible name at all.
  - The shadcn filter-operator select is named by `messages.filtering.operator`. Its visible text
    is the current operator, which says what is selected but not what the control is, and a
    filtered grid renders one per column.

- 71a834f: Give the load-more row's cell a `data-slot`.

  The row itself is marked `data-slot="load-more-row"`, but the full-width `<Td>` inside it was
  written without one — in both the plain and the virtualized body — so it fell through to the kit's
  own default (`data-slot="table-cell"` under shadcn) and stopped matching any selector written
  against the documented contract.

  Found by the new `contract/row-slot` sweep, which asserts that every row and cell the grid puts in
  its body carries a slot this layer owns. That sweep exists because this is the fourth instance of
  the same defect; the previous three were each found by accident while testing another feature.

- 71a834f: Stop `editing.mode: 'modal'` from opening the row behind its own dialog.

  Every mode but `cell` sets the same `editing.rowId`, and the body cell tested only for that — so
  raising the edit dialog also swapped the target row's cells for inputs. The row underneath the
  overlay became a second live form bound to the same values: four extra focusable controls, a row
  that changed height on open, and a duplicate of every field in the accessibility tree.

  It stayed invisible for as long as it did because a Radix dialog `aria-hidden`s everything behind
  it, so under shadcn the second form was in the DOM but not in the accessibility tree; HeroUI's
  overlay does not, and there both were reachable. The cell now opens for `row` and `cell` only.

- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
  - @ez-kit/data-grid-core@0.3.0

## 0.2.0

### Minor Changes

- ed0250e: **Breaking:** the rest of the second API audit — exports, closed sets, and two either/or types.
  - **`column.filtering.component` gets the `config` it was already being handed.** The runtime has
    always passed the column's `cell.config` to a custom filter input; the type declared only
    `{ value, onChange }`, so a custom filter for a `select` column could not read the very `items`
    the column was declared with without a cast. `InputComponentProps<TConfig>` now carries it, and
    the React adapter's `CellInputProps` is an alias of it rather than a second hand-written copy.
  - **`pagination.threshold` is a real either/or.** `{ rows }` drives the virtualized detection path
    and `{ px }` the `IntersectionObserver` one, so only ever one is consulted — but both keys
    compiled, and which one did nothing depended on whether virtualization was on. It now uses the
    `?: never` arms its sibling `PaginationTotals` already used, exported as `LoadMoreThreshold`.
  - **Two more closed sets get their const half** (`.claude/rules/typescript/coding-style.md`):
    `BuiltInCellType` and `BuiltInSortingFn` were bare unions. `BASE_CELL_TYPE_IDS` is now derived
    from `BuiltInCellType` rather than re-listed, with a compile-time proof that the members and
    `BaseCellTypes`' keys are the same set in both directions.
  - **One sort-direction type.** `SortIndicatorProps.sortDir: SortDirection | false` and
    `DataGridHeaderCellRenderArgs.sortDirection: HeaderSortDirection` were two spellings of one fact
    on two public surfaces. Both are now `sortDirection: ColumnSortDirection` (`asc` / `desc` /
    `none`); `SortDirection` stays the two-member set for a direction someone _picks_, which is a
    different question. `HeaderSortDirection` is gone.
  - **The kit factory's defaults key is `defaults`**, matching the provider prop it sits under —
    `createDataGrid({ defaults })`, not `defaultOptions`.
  - **Exports.** Added: `ColumnRenderer` and `ExoticComponentLike` (named by every public renderer
    slot, previously unnameable), `DATA_GRID_DEFAULTS` (referenced from public JSDoc and a whole
    docs page, previously not exported). Removed: the six `Normalized*` config types, which are this
    package's plumbing and had zero uses outside it, and `defaultComponents`, whose type claimed a
    complete registry while the value held nothing — spreading it typechecked and then crashed.

- 9707040: Share the between-filter behaviour across UI kits, and fix two drifted spots.

  `@ez-kit/data-grid-react` now exports `useBetweenValue` (branch selection, slider bounds,
  `NaN`-safe number handlers, preset gate) and `buildMultiSelectLabel` (the multi-select trigger
  label). Both kits' `BetweenInput` / `MultiSelectFilter` render against them, so this behaviour
  is defined once instead of per kit.

  Fixes carried by the move:
  - **shadcn**: the between filter's number inputs now honour the column's `min` / `max`. They
    had silently dropped both, so values outside the configured range were accepted there while
    the heroui kit rejected them.
  - **heroui**: the pagination label and the infinite-scroll load-more row were styled with
    `text-default-500`. HeroUI v3 has flat `--muted` / `--default` tokens and no `default-500`
    step, so the utility compiled to nothing and neither element was actually muted. Both now go
    through the kit's `var(--muted)` convention.

  The shadcn calendar range picker now publishes only a **complete** range. react-day-picker
  resolves the first click to a same-day range (`addToRange` returns `{ from: day, to: day }`
  while `min` is 0), so the previous code applied a one-day filter on the way to the range the
  user was drawing — and fired a request for it on a server-driven grid. The first click is now
  held locally and the filter is written once the second click closes the range, matching the
  heroui kit, where react-aria keeps the same pending anchor internally.

- ed0250e: **Breaking:** bulk delete moves from `selection.panel` to `deleting.bulk`.

  Deleting the selection is the delete feature operating on more than one row, but its handler and
  its prompt lived on the config of the bar that happens to render the button. The two halves never
  met: a grid with `deleting: { onDelete, confirmation }` got no bulk affordance at all until it
  repeated the handler _and_ the confirmation copy under `selection.panel`, and `ConfirmationOptions`
  was therefore configured twice for one concept.

  ```ts
  // before
  selection: { panel: { onDelete: ({ selectedRows }) => …, confirmation: true } }

  // after — one word when the per-row handler already does the job
  deleting: { onDelete, bulk: true }

  // after — one call for the whole set
  deleting: { onDelete, bulk: { onDelete: ({ rowIds }) => api.removeMany(rowIds), confirmation: true } }
  ```

  - `deleting.bulk` is the usual scalar-or-object: `true` loops `deleting.onDelete` over the
    selection (sequentially, so a store that mutates per call sees each write land), an object adds
    a single-call `onDelete` and its own `confirmation`.
  - `BulkConfirmationOptions.description` receives the **selected rows**, not a row — a prompt that
    cannot say "Delete 3 orders?" is not a prompt for deleting three orders.
  - The deleted ids leave `state.rowSelection` once the handler resolves, so the bar never counts
    rows that no longer exist. Clearing it by hand from every handler is no longer needed.
  - New on the table: `table.deleteRows(rowIds)`. `table.confirmBulkDelete()` now runs the delete
    (and returns a promise) rather than only clearing the staged flag — the handler lives in core
    now, so core runs it.

- fe267fa: `cellTypes` layers entry by entry instead of replacing whole cell types.

  Every registry merge in the package was a shallow spread over ids — `<DataGrid cellTypes>`,
  `extendDataGrid`, and nested `<CellTypesProvider>` alike. Naming an id the kit had already
  registered therefore replaced the entire definition, which is almost never what the call reads
  as: `cellTypes={{ date: { view: MyDate } }}` looks like "keep the kit's date cell, swap its
  view" and instead dropped its `edit`, `filter` and the config the type declared.

  The same defect made `baseCellTypes` a trap. Six of its nine entries carry only a config
  declaration — they exist so kits can spread them — so passing `baseCellTypes` straight to a grid
  blanked out every renderer the kit had registered, and six of the nine advertised cell types
  silently rendered nothing. Nothing caught it: the ids all type-check.

  All three sites now merge per entry, so keys the override omits keep the base's value. Full
  replacement is still available by spelling the whole definition out. Nested providers gain the
  same behaviour, which is what their documented "override a kit cell type for a subtree" was
  already claiming to do.

- fe267fa: One activation verb across the UI-kit contract, and two casts removed from the HeroUI core blocks.

  **Breaking: `ClearFiltersButtonComponentProps.onPress` is now `onClick`.** It was the only
  activation handler in the contract spelled `onPress`; every sibling uses a semantic verb
  (`onClear`, `onRemove`) and `ChevronProps` already used `onClick`. React Aria — and through it
  HeroUI v3 — accepts `onClick` as an official alias of `onPress`, so a kit that wants to keep
  pressing through React Aria still can: the HeroUI kit wires `onPress={onClick}`. A kit
  implementing this component renames the prop; nothing else changes.

  **HeroUI `Button` no longer fakes a MouseEvent.** It used to wire `onPress` and cast the
  React Aria `PressEvent` to a React `MouseEvent` before handing it to the contract's handler —
  an object with neither `currentTarget` nor `preventDefault`, typed as if it had both. `onClick`
  is now forwarded straight through, so the handler receives the real synthetic event it is typed
  for. Covered by tests for pointer activation, keyboard activation and the `disabled` mapping.

  The remaining cast in `Button` and `Input` is narrowed from `as unknown as` to a plain `as`,
  with a comment: it exists only because react-aria-components declares its optional props
  without `| undefined`, which `exactOptionalPropertyTypes` rejects. The two shapes agree on
  every prop name and value type.

- ed0250e: Give every remaining closed set in the data-grid a named `const` object, matching the fourteen
  that already had one (`ColumnAlign`, `ColumnPinSide`, `ExpandingMode`, `RowActionsVariant`, …).

  **No consumer code changes.** Each set is a `const` object **plus** a same-named union of the
  bare literals, so `resizing: { mode: 'onEnd' }`, `filtering: { variant: 'popover' }`,
  `pagination: { mode: 'infinite', trigger: 'manual' }` and `validateOn: 'blur'` compile exactly
  as before and still need no import — a TS `enum` would have broken all four, which is why these
  are const objects. The named members are additive: a new way to write the same values, for
  anyone who prefers `ColumnResizeMode.OnEnd` to the string.

  New from `@ez-kit/data-grid-core`: `MultiSortEvent`, `ColumnResizeMode`, `ColumnResizeDirection`,
  `LoadMoreDirection`, `PaginationMode`, `ColumnSortUndefined`, `BadgeVariant`, `SystemColumnType`,
  `ValidateOn`, `CommitStatus`, `DraftAxis`, `BetweenInputVariant`, `BetweenInputType`.

  New from `@ez-kit/data-grid-react`: `SortDirection`, `HeaderSortDirection`, `FilterChipKind`,
  `FilteringVariant`, `FilterChipsPosition`, `LoadMoreTrigger`.

  Three props that spelled a set out inline now name it, so a kit can switch on the same symbol
  the grid writes: `ThProps.pinned` / `TdProps.pinned` are `ColumnPinSide | false`,
  `SortIndicatorProps.sortDir` is `SortDirection | false`, and `LoadMoreRowProps.trigger` is
  `LoadMoreTrigger`. `PaginationConfig.mode` and `BetweenOperatorConfig.variant` gained names for
  sets that previously had none. All are the same string literals as before.

  `ColumnSortUndefined`'s const half carries only the two named members (`First`, `Last`); the
  union keeps its `-1 | 1 | false` arms, which are TanStack's raw numbers and the absence of any
  placement — neither is a named position.

- fe267fa: Columns can say how they are aligned.

  Until now they could not. A right-aligned numeric column meant `headerClassName: 'text-right'`
  plus `cellClassName: 'text-right'` — the same intent spelled twice, in kit-specific Tailwind, on
  every such column. `align` says it once:

  ```ts
  { accessorKey: 'total', align: 'end' }                          // header, cells and footer
  { accessorKey: 'total', align: { cell: 'end', header: 'start' } }  // the exception
  ```

  `'start'` / `'center'` / `'end'`, not `'left'` / `'right'`: this axis flips with the text
  direction, and the grid already treats RTL as first-class (`sizing.direction`). Column _pinning_
  keeps `'left'` / `'right'` — a pinned column sticks to a viewport edge, which does not flip.

  The React layer emits `data-align` on the header, body and footer cells, and the shared structural
  stylesheet turns it into alignment. Kits inherit it without writing any CSS, and the react package
  keeps its no-visual-styling rule: alignment is layout, and it must look the same in both kits.

- fe267fa: **Breaking:** a column's `pinning` keys are `side` / `initialSide`, and the common case is a scalar.

  `pinning: { pin: 'left' }` stuttered — the feature's name was repeated inside its own config, and
  `pin` named the feature where every neighbour names the state (`visibility: { initialHidden }`, not
  `initialVisibility`). The value here is not a switch but an edge, so the key now says so:

  ```ts
  { accessorKey: 'id', pinning: 'left' }                   // static — no pin section in the menu
  { accessorKey: 'id', pinning: { initialSide: 'left' } }  // seed — the user may move it
  { accessorKey: 'id', pinning: false }                    // pinning disabled for this column
  ```

  The scalar is the long `{ side: 'left' }`, normalized on the way into column meta, and it is the
  same scalar-or-object shape `align` and `width` use: one word for the common case, an object only
  where the scalar cannot say enough.

  `ColumnPinSide` is exported as a const object plus a same-named union. It stays `'left' | 'right'`
  rather than `'start' | 'end'` on purpose: a pinned column sticks to a viewport edge, and that edge
  does not flip with the text direction.

  Migration is a rename: `pin` → `side`, `initialPin` → `initialSide`, or drop the object entirely
  where it held only `pin`.

- fe267fa: **Breaking:** `size` / `minSize` / `maxSize` on a column collapse into one `width`.

  Three fields for one property of a column, and all three named in TanStack's vocabulary rather
  than the grid's — they were the last raw pass-throughs left on a public column def. `width` says
  what it is, in the same scalar-or-object shape `align` and `pinning` use:

  ```ts
  { accessorKey: 'name', width: 200 }                              // was size: 200
  { accessorKey: 'name', width: { default: 200, min: 80, max: 400 } }  // was size/minSize/maxSize
  ```

  Whether the user may _change_ a width stays `resizing: false`, deliberately not a field inside
  `width`: it belongs in the row of per-column feature switches next to `sorting`, `filtering` and
  `visibility`, and moving it would make column resizing the one feature spelled somewhere else.

  Migration: `size: n` → `width: n`; a column carrying bounds → `width: { default, min, max }`.

- ed0250e: Close the gaps a fourth pass over the public API turned up. Breaking, and pre-1.0, so it ships
  as a minor.

  **A column's input slots now hand you a typed `config`.** `filtering.component` and
  `editing.component` / `creating.component` always received the column's `cell.config`, but the
  slot's type rejected the annotation that would name it — so reading `config.items` on a `select`
  column meant a cast. The slots are declared through the new `ColumnInputRenderer`, whose props
  compare bivariantly, so `(props: InputComponentProps<SelectCellConfig>) => …` is accepted.
  `FieldState` also gained a `TValue` parameter, bound from the column's `accessorKey`: an edit
  field on a `number` column sees `value: number`.

  **One name per prop shape.** `CellInputProps` is gone. It was exported, documented as the type a
  registered cell type's `filter` slot receives, and used by nothing — those slots take
  `FieldState`. A column's own `filtering.component` keeps the smaller `InputComponentProps`.

  **Renames, one concept one word:**
  - `Toolbar.left` / `Toolbar.right` → `Toolbar.start` / `Toolbar.end`. The bar is a flex row, so
    the slots swap sides under RTL; `align`'s logical vocabulary applies, `pinning`'s physical one
    does not.
  - `editing.validateDebounceMs` / `creating.validateDebounceMs` → `debounce`, at both the table
    and the column level, matching `filtering.debounce` and `globalFiltering.debounce`.
  - `pagination.pageSizeOptions` → `pagination.items` — the word this API already spends on "the
    values a control offers", and the name of the `PageSizerProps.items` it feeds.
  - `LoadMoreRowProps.hasMore` and `InfiniteController.hasMore` → `hasNextPage`, matching the
    `pagination.hasNextPage` option they carry.
  - `ClearFiltersButtonComponentProps` → `ClearFiltersButtonProps`, matching every other kit
    contract.
  - `<DataGrid.SortTrigger>` → `<DataGrid.SortMenuTrigger>` (with `DataGridSortMenuTriggerProps` /
    `…RenderArgs`). It mounts the kit's `SortMenu`; the name now matches both that and the
    `data-slot="sort-menu-trigger"` the kits already emit, and no longer collides with the header's
    per-column `data-slot="sort-trigger"`.
  - `resizing.direction` → the root `direction` option, with `ColumnResizeDirection` renamed
    `GridDirection`. Text direction is a fact about the grid, not a resize setting, and it now
    applies whether or not resizing is enabled.

  **`enabled` reaches nested configs.** `pinning.column`, `pinning.row`, `virtualization.row`,
  `deleting.confirmation`, `deleting.bulk.confirmation`, `selection.bar`, `filtering.chips`,
  `filtering.toolbar` and the three `fallbacks.*` entries all take the shared feature toggle, so a
  config that arrived from a defaults layer can be switched off for one grid without restating it.

  **`filtering.chips` takes the scalar form** — `chips: 'below'` alongside the object, the same
  shape as a column's `align`, `width` and `pinning`.

  **`DATA_GRID_DEFAULTS` is complete.** It now carries every default value under its option path —
  sorting, selection, expanding, resizing, virtualization, row actions, editing, creating, layout,
  the `link` cell target and the grid direction — with the core-owned numbers re-exported from
  `@ez-kit/data-grid-core` (`DEFAULT_VALIDATE_DEBOUNCE_MS`, `DEFAULT_ROW_ESTIMATE_SIZE`,
  `DEFAULT_ROW_OVERSCAN`) rather than restated. The docs' "Default Values" page matches it.

  **`data-slot` on the fallback rows.** `EmptyStateRow` and `NoResultsRow` rendered
  `<Tbody><Tr><Td>` with no slot at all, so the structural stylesheet's rules applied to the
  loading body and not to them; both now mirror `LoadingBody`. The kits' `Pagination` and
  `PageSizer` gained `data-slot` too.

- f92d88b: Close the gaps a fifth pass over the public API turned up. Breaking, and pre-1.0, so it ships as
  a minor.

  **`visibility.onChange` and `expanding.onChange` now fire.** Both were typed, documented and
  re-exported on their `React*` config — and both were dropped before reaching the core. The React
  layer rebuilt those two feature configs with an **allowlist**, picking the core fields by name, so
  anything it had not heard of vanished: a grid that asked to be told when a column was hidden, or
  when a row was expanded, was never told, and nothing failed. `visibility` was collapsed all the
  way to `isFeatureEnabled(visibility)`. Both splits are strips now — take the config, remove the
  React-only key, pass the rest — which is what `selection` and `globalFiltering` already did, and
  `globalFiltering`'s own comment had already recorded the lesson. `feature-on-change.test.tsx`
  covers every feature's `onChange` end to end so the class of bug cannot come back quietly.

  **`table.grid.visibility` and `table.grid.sorting` are resolved values.** They were the raw
  `boolean | Config` union — alone among the fields of `ResolvedGridOptions`, whose entire purpose
  is that nobody re-derives what the grid already decided. Every reader, the built-in `Toolbar`
  included, had to repeat `cfg === true || (typeof cfg === 'object' && Boolean(cfg.toolbar))`. Both
  are now `NormalizedFeatureToolbarConfig | undefined` — `{ toolbar: boolean }` when the feature is
  on, `undefined` when it is off. Behaviour is unchanged: `visibility: true` still auto-mounts the
  Columns toggle and the object form still needs `toolbar: true`.

  The shapes `ResolvedGridOptions` is built from are exported too — `NormalizedFeatureToolbarConfig`,
  `NormalizedFilterChipsConfig`, `NormalizedFilteringToolbarConfig`, `NormalizedGlobalFilteringConfig`,
  `NormalizedInfiniteConfig`, `NormalizedPageWindowConfig`, `NormalizedVirtualizationConfig`. The
  type is public and a UI kit reads it through `useGridOptions()`, so the names of its members had
  to be nameable.

  **`PendingCount` is keyed by `DraftAxis`.** `DraftAxis`'s contract has always said an axis
  doubles as the key into `AppliedState` and `PendingCount`; it was true of the first and not the
  second, which spelled the same three axes `sorting` / `filters` / `search` — so
  `pending[DraftAxis.ColumnFilters]` was a type error and one axis answered to three words across
  the state slice, the count and the table option. The keys are now `sorting` / `columnFilters` /
  `globalFilter`, and `globalFilter` counts (`0` or `1`) rather than flagging, so the three fields
  share a type. `DraftBarProps.pending` is the core `PendingCount` verbatim instead of a
  hand-written twin, and the kits' bars emit `data-pending-column-filters` /
  `data-pending-global-filter`.

  **Deleting owns a state slice, like the other two write features.** `state.pendingDeleteRowId`
  and `state.pendingBulkDelete` — two flat keys on `TableState`, neither named for the feature —
  are now one `state.deleting: { pendingRowId, pendingBulk }`, matching `state.editing` and
  `state.creating`. `table.deleting.getState()` joins `table.editing.getState()` and
  `table.creating.getState()`, so the three write features read the same way their shared API doc
  already claimed. `initialState` forbids the `deleting` slice, as it already forbade the two keys
  it replaces.

  Migrating: `useDataGridState((s) => s.pendingDeleteRowId)` → `(s) => s.deleting.pendingRowId`,
  `s.pendingBulkDelete` → `s.deleting.pendingBulk`.

  **`ColumnMeta.columnPinning` / `columnAlign` → `pinning` / `align`.** Every other entry in the
  meta augmentation is named for the column option it carries (`filtering`, `editing`, `creating`,
  `visibility`); these two were not, so one concept answered to two words depending on whether you
  were writing the column or reading its meta — and `meta.columnPinning` read like TanStack's
  `state.columnPinning`, which is a different thing (the pinned-id lists, untouched here).

  **Docs corrected against the types.**
  - `initialState.pagination` was documented as replacing the whole pagination slice and silently
    overriding `pagination.pageSize`. It seeds **per key**: a deep link to page 3 is
    `{ pageIndex: 2 }` and nothing more, and the omitted `pageSize` keeps the one the option set.
    The old text told authors to restate a `pageSize` they had no opinion about — which is exactly
    how a page opens on a size nobody asked for.
  - The Column Visibility page said the feature "has no dedicated `onChange`". It has one (it just
    did not work — see above), and the page now documents it, along with `visibility.toolbar`.
  - The pagination options table gained `pagination.toolbar` and `pagination.pageCount`, and no
    longer calls `rowCount` "required" under `manual` — `pageCount` is the alternative, and the
    type forbids both.
  - Fixed a mangled source link on the Column Visibility page and two JSDoc sentences whose
    "it was `X`" named the new name rather than the old one.

- a132c57: Close eight defects the sixth API audit turned up.

  **`selection.column` sees the real row type.** `ReactSelectionConfig` was declared as
  `SelectionConfig & { bar }`, dropping the type argument, so a replacement select-all header was
  handed `HeaderContext<object>` and `row.original.name` did not compile. `expanding.column` and
  `rowActions.column` had always passed it.

  **One node vocabulary across the three system columns.** `RowActionsConfig` spent a single type
  parameter on two unrelated things — a menu entry's `icon`, which needs an element, and
  `column.header`, which is column-header content and must accept a string like any other header.
  It is now `RowActionsConfig<TRow, TIcon, TNode>`, with `TIcon` in the position the old single
  parameter held, and `SelectionConfig` / `ExpandingConfig` gained the same `TNode`. Under React
  all three now type `column.header` as `ReactNode`, where selection and expanding previously
  checked nothing at all and row actions rejected `() => 'Actions'`.

  **Delete prompts see the row.** `ConfirmationConfig` / `BulkConfirmationConfig` are generic over
  the row type, so ``description: (row) => `Delete "${row.original.name}"?` `` needs no cast — the
  casts are gone from the docs examples.

  **Compound render arguments can be typed.** `<DataGrid.Body>`, `Table`, `Header`, `HeaderRow`,
  `HeaderCell`, `Row`, `Cell` and `Footer` take an optional row type argument —
  `<DataGrid.Body<Order>>` — and their `*Props` / `*RenderArgs` types are generic to match. The
  default is unchanged, so nothing has to be updated.

  **`<DataGrid.FooterRow>` and `<DataGrid.FooterCell>`.** The footer had no per-row or per-cell
  slot, so changing one footer cell meant hand-writing a `<td>` and re-deriving `colSpan`, the
  pinning offset, `align.footer` and `footerClassName`. These are the footer's counterparts to
  `HeaderRow` / `HeaderCell`, and the default footer is now built from them.

  **`SystemColumnDef.footerClassName`.** The three system columns could set `align.footer` but not
  the class beside it, though the default `<tfoot>` renders a cell for every column.

  **`ColumnMeta.filtering` carries the whole feature.** The resolved filtering config was five flat
  keys next to it — `filteringItems`, `facetedEnabled`, `defaultOperatorId`, `resolvedOperators`,
  `betweenOperatorConfig` — so `filtering.items` was read back as `meta.filteringItems`. They are
  now `meta.filtering.items` / `.faceted` / `.defaultOperator` / `.operators` / `.betweenOperator`,
  each named for the column option it holds, typed as the new `ColumnFilteringMeta`.

  **Docs: column and row pinning do have an `onChange`.** Both pages stated they do not, while
  `pinning.column.onChange` and `pinning.row.onChange` are wired and fire.

- a132c57: Close ten defects the seventh API audit turned up.

  **`align` reaches body and footer cells in every kit.** The structural stylesheet emitted
  `text-align` alone, which does nothing inside a cell a kit lays out with flex — shadcn's
  `<TableCell>` is `flex items-center` — so `align: 'end'` right-aligned a column's header in both
  kits and its values in only one of them: a numeric column with a total came out with the header at
  one edge and every value and the total at the other. The alignment rules now carry
  `justify-content` beside `text-align`, exactly as the header's `sort-trigger` rules already did.
  `justify-content` is inert on a block box, so kits that keep their cells as blocks are unchanged.

  **The selection bar and the three fallbacks are resolved like every other option.**
  `table.grid.selection.bar` was the raw `boolean | SelectionBarConfig` union and `grid.fallbacks`
  the raw `FallbacksConfig` — the last two options on `ResolvedGridOptions` that a reader had to
  settle for itself, which three components and four components respectively did. They are now
  `NormalizedSelectionBarConfig` (`variant` settled, `undefined` when the bar does not render) and
  `NormalizedFallbacksConfig` (all three states present with a settled `enabled`). A UI kit reading
  `useGridOptions()` could not have derived the bar's variant at all: its default lives in a
  constant the package does not export.

  **`selection.bar` takes the scalar its neighbours take.** `bar: 'inline'` — the render mode being
  the whole of what the option usually says — beside `filtering.chips: 'below'` and a column's
  `align` / `width` / `pinning`.

  **`visibility`'s two forms agree.** The object form defaulted `toolbar` to _off_ while the bare
  `true` defaulted it _on_, so adding an `onChange` to a working `visibility: true` silently removed
  the only control the feature has. Both forms now mount it; `toolbar: false` opts out. The rule
  across the config is that a feature's object form defaults `toolbar` exactly the way its bare
  `true` does — what that default _is_ still differs per feature, and deliberately.

  **Resolved options are keyed by the option path.** `grid.pagination.window.{siblings,boundaries}`
  is now `grid.pagination.{siblings,boundaries}`, and the top-level `grid.infinite` is
  `grid.pagination.infinite` — the options are `pagination.siblings`, `pagination.trigger` and so
  on, and `DATA_GRID_DEFAULTS` already keys them that way. Same defect as the `pageSizer` → `toolbar`
  rename before it. `NormalizedPageWindowConfig` is gone with the nesting.

  **`GridComponentsProviderProps` and `CellTypesProviderProps` are exported.** Both were declared and
  neither was reachable, so two of the three providers had props nobody could name.

  **`<CellTypesProvider cellTypes>`.** It was `types`, the one place the registry was not called
  `cellTypes` — `useDataGrid({ cellTypes })`, `<DataGrid cellTypes>`, `createDataGrid({ cellTypes })`
  and `ResolvedGridOptions.cellTypes` all agreed with each other and not with it.
  `CreateDataGridOptions.components` drops a redundant `Partial<>`, matching the two other places
  `GridComponents` is passed.

  **The pending draft can be persisted.** `extractState` reads the internal state, where the three
  deferred axes hold what the user is still composing — so a persisted view fed back through
  `initialState.sorting` restored the draft _already applied_, the one thing `draft` exists to
  prevent. `'draft'` is now a persistable key (opt-in, not in `DEFAULT_STATE_KEYS`) reported under
  the name `initialState.draft` reads it back under.

  **`DATA_GRID_DEFAULTS` keys are option paths again.** `layout.virtualHeight` and `cell.link.target`
  were defaults for options that do not exist; they are `layout.maxHeight.{default,virtualized}` and
  `cell.config.target` — the path the docs' defaults table already printed.

  **Docs: three drifts prose-only checks could not catch.** `production.mdx` documented
  `getPendingCount()` as `{ sorting, filters, search }` (the keys that were replaced by the
  `DraftAxis` ones); `createDataGrid`'s JSDoc still registered a cell type with an `edit` slot,
  renamed to `editing`; and `composition.mdx`'s `<DataGrid.HeaderCell>` table omitted `resizer`, so a
  custom header cell written from it lost the resize handle.

- 2f7c40d: Settle the data-grid public API so it stops moving. Breaking, pre-1.0 so shipped as a minor.

  **One vocabulary for options.**
  - Column `visibility` flips from `true | { … }` to `false | { … }` — `false` now turns hiding
    off for that column, matching every other per-column switch (`sorting`, `filtering`,
    `editing`, `resizing`).
  - Column `globalFilter` becomes `globalFiltering?: false`, and the table option `sizing` /
    `SizingConfig` becomes `resizing` / `ResizingConfig`. Names now match across levels.
  - `editing.variant` and `creating.variant` become `mode` (`EditingVariant` / `CreatingVariant`
    → `EditingMode` / `CreatingMode`). The rule from here: `mode` changes behaviour, `variant`
    changes layout only — so `rowActions`, `filtering`, `pagination` and `selection.panel` keep
    `variant`.
  - Every feature option reads the same way: `false`/omitted is off, `true` is on with defaults,
    an object is on **and** configured. New `enabled: false` keeps the settings while switching
    the feature off — what a shared defaults layer needs.
  - `toolbar` is the single word for auto-mounting a feature's control.
    `filtering.clearButton` → `filtering.toolbar` (`FilterClearButtonConfig` →
    `FilteringToolbarConfig`), and `pagination.toolbar` is new — `pageSizeOptions` is data again
    rather than a hidden switch. Omitting it preserves the current one-field behaviour.
  - `filtering.debounce` is the shared timing for every text filter and defaults to `250` (was
    `0`); `globalFiltering.debounce` falls back to it instead of carrying a second default.

  **Types and exports.**
  - `ReactExpandingConfig` collapses to `ExpandingConfig<TRow, ComponentType<…>>` — it was the
    one React config restated by hand, so the one guaranteed to drift.
  - `shadcn` and `heroui` now export their own `createColumns` / `createColumnHelper`. They were
    falling through to the headless versions, typed `TCustomCellTypes = never`, which compiled
    while silently not checking a column's custom `cell: { type: … }`.
  - New `useGridOptions()` and `ResolvedGridOptions`: the grid's resolved decisions — filter
    variant, debounce, which controls auto-mount — are now readable by a UI kit or a custom
    compound child, instead of living behind eighteen private `Symbol()` keys.

  **Composition.**
  - `<DataGrid.Footer />` renders a `<tfoot>` from each column's `footer`. Not in the default
    layout; place it inside a custom `<DataGrid.Table>` body.
  - `<DataGrid.Header>` accepts `children` (element or render function), so a custom header row
    no longer costs pinning, sticky positioning and virtualization.
  - `Tfoot` joins the core UI-kit contract — breaking for an external kit registered with
    `satisfies FullGridComponents`.
  - `Pagination`, `SelectionBar`, `SortTrigger`, `ColumnVisibilityTrigger` and `FilterPanel`
    take `children` as a render function receiving the model each already derives — the page
    totals with their trusted/unknown distinction, a confirmation-aware `onDelete`, the
    per-entry sort column lists, and each column's ready-made filter input. These are the
    derivations that are expensive to repeat and easy to get subtly wrong outside the grid.
    The slots that only forward to a kit component (`PageSizer`, `DraftBar`, the modals, the
    fallback rows) deliberately get nothing: they are already overridable through the kit
    registry, and for the fallbacks through `fallbacks.*.content`.
  - `DataGridRowProps` and `DataGridCellProps` are exported — writing a wrapper around
    `<DataGrid.Row>` was possible, naming its props was not.

- d709ff3: Make `cell.type` actually type-checked, group the layout options, and rename `virtualized`.
  Breaking, pre-1.0 so shipped as a minor.

  **`cell.type` is checked against the kit's registry again.** The `TCustom` parameter on `CellDef`
  was decorative: two independent defects cancelled it out. `CellType` carries a `(string & {})`
  tail, and `SimpleType` was derived from it with `Exclude`, which does not remove that tail — so
  `BasicCellDef` accepted every string no matter what was registered. On top of that both kits
  exported their registry as `export const cellTypes: CellTypeRegistry`, whose widening annotation
  collapsed the key union to `string`, so the bound `createColumns` was typed
  `ColumnDef<TRow, string>`. A typo like `cell: { type: 'raiting' }` compiled cleanly in every kit.

  `BuiltInCellType` (new, exported) is now the closed union and `SimpleType` derives from it;
  `CellType = BuiltInCellType | (string & {})` stays for `ColumnMeta`, where looseness is correct.
  Both kits export their registry with `satisfies`.

  Migration: a `cell.type` that no kit registers is now a compile error. Columns written inline into
  `useDataGrid({ columns })` are unaffected (`TableConfig.columns` is `ColumnDef<TRow, string>`).
  For the unbound `createColumns`, which cannot know a registry supplied at runtime through the
  `cellTypes` prop, name the types you mean: `createColumns<Row, 'money' | 'rating'>([…])`.

  **`stickyHeader` → `layout`.** The one presentational flag sitting among the feature toggles now
  lives in its own group, together with a `maxHeight` that had no API at all: it writes
  `--dg-table-max-height`, or `--dg-virtual-height` under virtualization, both of which previously
  had to be set on a parent element by hand.

  ```diff
  -useDataGrid({ data, columns, stickyHeader: true })
  +useDataGrid({ data, columns, layout: { stickyHeader: true, maxHeight: '32rem' } })
  ```

  `<DataGrid.Header stickyHeader>` is unchanged — it still overrides the grid option for one header.

  **`virtualized` → `virtualization`**, so it reads as a noun beside `pagination` / `selection` /
  `filtering`. `VirtualizedConfig` → `VirtualizationConfig`, `NormalizedVirtualizedConfig` →
  `NormalizedVirtualizationConfig`, `ResolvedGridOptions.virtualized` → `.virtualization`.

  **`initialState.pagination` seeds per key.** It is typed `Partial<PaginationState>` instead of
  TanStack's both-keys-required `PaginationState`, and merges into the resolved slice rather than
  replacing it. Seeding a deep link with `{ pagination: { pageIndex: 3 } }` no longer forces the
  caller to restate a `pageSize` it has no opinion about — and restating it wrong no longer silently
  overrode `pagination.pageSize`.

  **Fixed:** `createColumnHelper().date()` / `.image()` / `.progress()` and the registered-type
  helpers built `{ config: undefined }`, which is invalid under `exactOptionalPropertyTypes`. It
  only ever compiled because the over-wide `BasicCellDef` absorbed the shape.

- a132c57: data-grid: a column's `footer` now renders

  `column.footer` was the one column option that did nothing on its own — it reached TanStack,
  `<DataGrid.Footer />` could render it, and the default layout mounted neither, so a column
  declared a footer and nothing appeared. Declaring it is now enough, the way declaring `align` or
  `pinning` is.
  - **`layout.footer`** — omitted, the footer row mounts when at least one column declares a
    `footer`; `false` opts out (the way a grid drops a footer its shared columns declare under a
    defaults layer); `true` mounts it before any column declares one, for a `<DataGrid.Footer>`
    whose `children` supply the content.
  - **`layout.stickyFooter`** — keeps the totals row in view while the body scrolls, mirroring
    `layout.stickyHeader`. `<DataGrid.Footer>` takes a `sticky` prop, as `<DataGrid.Header>` does.
  - Both kits now lay the footer out in the column grid. shadcn's vendored `<TableFooter>` never
    got the `display: block` its header and body have, so the footer shrink-wrapped to a third of
    the table's width; HeroUI's table is a React Aria collection, which dropped the `<tfoot>`
    entirely — the kit now lifts it out of the collection and renders it into the real `<table>`.

  No behaviour changes for a grid whose columns declare no `footer`, and a hand-composed
  `<DataGrid.Table>` body still mounts only what you put in it.

- d709ff3: One `onChange` rule for every feature, and a fix for the selection callback that disabled
  selection. Breaking, pre-1.0 so shipped as a minor.

  **`selection: { onChange }` used to break row selection entirely.** The callback was carried by
  TanStack's `onRowSelectionChange`, which _replaces_ the built-in state writer (`makeStateUpdater`)
  rather than running beside it — so the handler fired, nothing was ever written to
  `state.rowSelection`, and every checkbox went dead. The existing test passed throughout because it
  only asserted that the callback fired. Selection now goes through the same state funnel as every
  other feature, and the suite asserts the state as well as the call.

  **Every feature with a slice in `TableState` now has an `onChange` taking that slice.** New:
  `columnVisibility.onChange`, `pinning.column.onChange`, `pinning.row.onChange`,
  `resizing.onChange`, `expanding.onChange`. Persisting or mirroring any of them no longer means
  subscribing to `onStateChange` and diffing by hand.

  Pinning groups two independent features over two slices, so each sub-config carries its own
  callback — `pinning: { column: { onChange } }` / `pinning: { row: { top: true, onChange } }` —
  rather than the group carrying one callback for both. `resizing.onChange` reports `columnSizing`
  only; `columnSizingInfo` churns on every pointer move mid-drag.

  `columnVisibility` accordingly widens from `boolean` to `boolean | ColumnVisibilityConfig`, and
  the React layer's `ColumnVisibilityUIConfig` now extends it.

  **`selection.onChange` signature.** The slice comes first, like everywhere else; the selected ids
  follow as a convenience:

  ```diff
  -selection: { onChange: (rowIds) => … }
  +selection: { onChange: (rowSelection, rowIds) => … }
  ```

  **`sorting.removable` → `sorting.clearable`.** `MultiSortConfig.removable`, one level below, means
  something else — removing a _column_ from the multi-sort set. Two behaviours under one word is how
  a config gets misread; the table-level one is now named for what it does.

  **`pagination`: `rowCount` and `pageCount` are a real either/or.** "Supply one, not both" lived
  only in a JSDoc sentence. `PaginationTotals` (exported) makes supplying both a compile error.

- d709ff3: Finish the composition ladder in the header, and stop interactive header content from sorting.

  **`DataGrid.HeaderRow` and `DataGrid.HeaderCell`.** `DataGrid.Header` took `children` and nothing
  else, so giving one column a header of its own meant replacing the whole header and
  re-implementing sorting, the column menu, resizing, the inline and popover filters, pinning and
  the selection column — for every column. The body got `Row` / `Cell` for exactly this; the header
  now has the matching pair.

  ```tsx
  <DataGrid.Header>
  	{({ headerGroups }) =>
  		headerGroups.map((group) => (
  			<DataGrid.HeaderRow
  				key={group.id}
  				headerGroup={group}
  			>
  				{({ headers }) =>
  					headers.map((header) =>
  						header.column.id === 'status' ? (
  							<DataGrid.HeaderCell
  								key={header.id}
  								header={header}
  							>
  								…
  							</DataGrid.HeaderCell>
  						) : (
  							<DataGrid.HeaderCell
  								key={header.id}
  								header={header}
  							/>
  						),
  					)
  				}
  			</DataGrid.HeaderRow>
  		))
  	}
  </DataGrid.Header>
  ```

  `HeaderCell`'s render function hands back the default header's own parts — `label`, `sortTrigger`,
  `menu`, `filter`, `resizer` — so a custom cell keeps the ones it still wants instead of rebuilding
  them, and can place its own controls outside the sort affordance. They arrive as nodes rather than
  as four more exported components.

  **A button in `column.header` no longer sorts the column too.** The column's header content sits
  inside the sort affordance, because clicking a column's name to sort it is how every table works —
  but that meant any button, link or input placed there fired the sort as well, since the click
  bubbled straight into the handler. Clicks (and Enter/Space) originating on an interactive
  descendant are now ignored by the sort handler. Clicking the name still sorts.

  **Fixed in the HeroUI kit:** its `Thead` found the row-header column by walking the rendered JSX
  for a `data-column-id` prop, so it depended on the exact element shape the shared layer happened
  to produce. It now reads the first visible non-system column from the table model instead — the
  same column, but one a component boundary cannot hide.

- fe267fa: Settle the state-reading hooks, and stop `pagination.toolbar` from disabling a hand-placed PageSizer.

  **Hooks.** Four overlapping hooks with names that did not say what they did are now four with one job each, and the broad-subscription footgun is gone:
  - `useTable(selector?)` → **removed**. Its no-argument form subscribed to the entire `TableState`, so eighteen built-in components re-rendered on every keystroke in a filter box. Replaced by `useDataGridTable<TRow>()`, which reads the table and subscribes to nothing.
  - `useDataGridStore(selector)` → renamed **`useDataGridState(selector)`**. Same behaviour; the name now matches what it returns (a slice of state, not a store).
  - `useDataGridInstance<TRow>()` and `useDataGridTable<TRow>()` take an optional row type, so composing a custom body or a kit `ActionsCell` no longer erases `row.original` to `any`.
  - `useTableContext`, deprecated and unexported, is deleted.

  A component that needs both writes them together, and the subscription is now visible at the call site:

  ```tsx
  const table = useDataGridTable<User>()
  useDataGridState((s) => s.columnVisibility)
  ```

  `useDataGridState((s) => s)` is the explicit broad subscription where one is genuinely wanted.

  **`ActionsCellProps<TRow>`** takes an optional row type for the same reason; omitted, it behaves as before.

  **PageSizer.** `pagination: { toolbar: false }` documented that `<DataGrid.PageSizer />` still worked when placed by hand, but the resolver erased `pageSizeOptions` along with the auto-mount, so the hand-placed control rendered nothing. Mounting and data are now separate: `grid.pagination.pageSizer` governs whether the toolbar mounts it, `grid.pagination.pageSizeOptions` is resolved whenever page-based pagination is on — which also means a hand-placed PageSizer works under a bare `pagination: true`, falling back to the default size list.

  **Compound member prop types are exported**, matching their thirteen siblings: `DataGridActiveFiltersBarProps`, `DataGridClearFiltersButtonProps`, `DataGridCreateTriggerProps`, `DataGridGlobalFilterInputProps`.

- d709ff3: Mount custom renderers instead of calling them.

  `flexRender` invoked a renderer as `Comp(props)`. This package reimplements it because it depends
  on `@tanstack/table-core` alone, and the reimplementation dropped the one thing that matters:
  `@tanstack/react-table`'s own `flexRender` does `createElement(Comp, props)` and recognises the
  exotic wrappers via `$$typeof`.

  Calling a renderer gives it no fiber of its own, so its hooks land on the caller's. In
  `renderFilterInput` the branch taken depends on the selected operator, so switching operators
  reordered the hooks of whatever the previous branch had rendered and crashed the caller. It also
  meant `memo(...)` and `forwardRef(...)` — objects, not functions — were rejected outright, no cell
  could sit under its own error boundary, and none could be memoised.

  Every renderer is now mounted: `cell.component`, `filtering.component`, `editing.component`,
  `creating.component`, and all four registry slots (`view` / `edit` / `creating` / `filter`). They
  may use hooks, be wrapped in `memo` / `forwardRef` / `lazy`, and appear in React DevTools.

  `CellTypeDefinition`'s four slots are typed `ComponentType<Props>` rather than
  `(props) => ReactNode`, so the exotic wrappers pass the type check as well as the runtime one.
  Every plain function component still fits.

  One thing to know: a renderer's identity is now its component type, so a renderer rebuilt on every
  render remounts on every render — visible as a lost input focus. Column definitions already had to
  be stable for TanStack's sake; this makes an unstable one show up instead of merely wasting work.
  Build them with `createColumns` outside the component, or memoise them.

- d709ff3: Type-check what a column's renderers return.

  `header`, `footer`, `cell.component`, `filtering.component`, `editing.component` and
  `creating.component` all returned `unknown`. That is the honest type in core, which is
  framework-agnostic and never calls them — but it reached React unchanged, so a renderer could
  return anything at all, JSX inside one was unchecked, and there was no autocomplete.

  `ColumnDef` (and `CellDef`, `ColumnFilteringConfig`, `ColumnEditingConfig`,
  `ColumnCreatingConfig`, `createColumns`, `createColumnHelper`) take a `TNode` parameter,
  defaulted to `unknown`. `@ez-kit/data-grid-react` re-exports `ColumnDef` / `CellDef` /
  `ColumnHelper` / `createColumns` / `createColumnHelper` with `TNode` bound to `ReactNode`, and
  every kit inherits that through its bound factory. This is the same technique `ExpandingConfig`
  already used for `renderExpanded`, and for the same reason: a hand-written React twin of the
  column def could only ever drift out of sync with core.

  The slot type is `ColumnRenderer<TProps, TNode>` — a function returning `TNode`, **or** an
  `ExoticComponentLike` (`{ $$typeof: symbol }`), which is what `memo(...)` and `forwardRef(...)`
  produce. They already worked at runtime; now they typecheck too.

  Nothing to migrate: a renderer returning `ReactNode` still satisfies core's `unknown`, so React
  columns stay assignable to `TableConfig['columns']`. A renderer that was returning something
  which is _not_ a valid `ReactNode` becomes a compile error — which is the point.

- fe267fa: Type `cell.config` from the cell-type registry, so a kit-bound `createColumns` actually checks it.

  **The defect.** `CellDef` was a hand-written union of seven arms plus an open `custom` arm for project-registered types. The moment a kit registered a type under an id the union already had — which every kit does, since they all register `text`, `number`, `select`, … — the open arm swallowed it. The result was that the _unbound_ core helper checked cell configs strictly while the kit-bound one, the one every consumer actually calls, checked nothing:

  ```ts
  // @ez-kit/data-grid-core — rejected, correctly
  createColumns<Row>([{ accessorKey: 'status', cell: { type: 'select' } }])
  //                                                  ^ Property 'config' is missing

  // @ez-kit/data-grid-shadcn — the same code, silently accepted
  createColumns<Row>([{ accessorKey: 'status', cell: { type: 'select' } }])
  createColumns<Row>([{ accessorKey: 'qty', cell: { type: 'number', config: { anyTypoAtAll: 1 } } }])
  ```

  **The fix.** A cell type now declares the config it accepts, and the column type is derived from the registry rather than restating it:

  ```ts
  export const cellTypes = {
  	rating: defineCellType<{ max: number }>()({ view: RatingView, edit: RatingInput }),
  }
  ```

  `config` is then **required** on that type's columns when its config has a required field, **optional** when every field is optional, and **rejected** when the type declared no config — all derived, none of it written twice. Custom types get exactly the checking the shipped ones get, which is the reverse of the old behaviour: built-ins were checked and a project's own types were not.

  **Breaking changes**
  - `ColumnDef`, `CellDef`, `ColumnHelper`, `createColumns` and `createColumnHelper` take a **registry** as their cell-type parameter instead of a union of ids. `createColumns<Row, 'rating'>` becomes `createColumns<Row, typeof myCellTypes>`; a registry key union cannot carry each type's config, which is the whole point.
  - `createColumnHelper`'s runtime argument is the registry's ids (unchanged in shape). Omitted, it still yields the shipped contract's builders — `createColumnHelper<Employee>()` keeps answering to `.text()` / `.select()` / `.badge()`.
  - The builder now offers **exactly** the registered ids. Passing your own ids no longer also grants the built-in methods; spread `baseCellTypes` into your registry to keep them.
  - Cell types must be declared with `defineCellType` for their config to be recorded. A bare object literal still works as a registry, it simply declares no config.
  - `createColumnHelper(...).custom({ type, config })` stays the deliberately unchecked escape hatch for a type registered at render time via `<DataGrid cellTypes={…}>`.

  **New exports** — `defineCellType` and `CellTypeRegistry` from `@ez-kit/data-grid-react`; `baseCellTypes` from `@ez-kit/data-grid-react/cell-types`; `BaseCellTypes`, `BASE_CELL_TYPE_IDS`, `CellTypeRegistryShape`, `ConfigOf`, and the `TextCellConfig` / `NumberCellConfig` / `BooleanCellConfig` declarations from `@ez-kit/data-grid-core`.

  `@ez-kit/data-grid-shadcn`'s `src/index.test.ts` locks the behaviour with `@ts-expect-error` assertions, so a regression fails `pnpm typecheck` rather than passing silently.

- d709ff3: Let a grid style and compose individual rows and cells. Purely additive.

  **`rowProps`** resolves DOM props per row and forwards them to the kit's `Tr`:

  ```tsx
  useDataGrid({
  	data,
  	columns,
  	rowProps: (row) => (row.original.status === 'failed' ? { className: 'bg-red-50' } : undefined),
  })
  ```

  "Highlight the failed rows" — the most ordinary request a table gets — had no route through the
  API. Replacing the kit's `Tr` reaches every row and knows nothing about the data; a
  `<DataGrid.Body>` render function reaches the data but gives up pinned rows, expanded panels, the
  creating row, the fallback states, the infinite footer and the refetch overlay along with the
  default body. Structural attributes (`data-slot`, `data-row-id`, `data-depth`, `data-pinned`,
  `data-virtual`) are applied after the consumer's and win; `className` and `style` are merged.

  **Column class names** — `headerClassName`, `cellClassName`, `footerClassName` on `ColumnDef`.
  `cellClassName` also takes a per-cell function, so it can key off the value or the row:

  ```ts
  { accessorKey: 'balance', cellClassName: ({ value }) => (Number(value) < 0 ? 'text-red-600' : undefined) }
  ```

  Three names rather than one `className`, because a single field would have to mean "header and
  cells alike" — right-alignment wants both, a value-driven highlight only the cells.

  **`<DataGrid.Row>` and `<DataGrid.Cell>` take children**, as `ReactNode` or a render function
  (`{ row, cells }` and `{ cell, row, value }`). The composition ladder stopped at
  `<DataGrid.Body>`: overriding anything below it meant rebuilding the row and cell shells by hand,
  losing the pinning offsets, the structural attributes and the column classes the stylesheet
  targets. Both slots keep their shell and replace only the content.

  New exported types: `RowPropsResolver`, `LayoutConfig`, `DataGridRowRenderArgs`,
  `DataGridCellRenderArgs`.

- a132c57: Make the data-grid packages importable from a Next.js App Router server component, and make the
  optional `zod` peer genuinely optional.

  **`'use client'` now survives the build.** The directive was written on 87 source files, and every
  one of them was an _inner_ module — tsup bundles each package into a single file and only keeps a
  directive that sits on the **entry**, so not one reached `dist`. Importing `DataGrid` from a server
  component therefore failed. `@ez-kit/data-grid-react`, `@ez-kit/data-grid-shadcn` and
  `@ez-kit/data-grid-heroui` now carry it on `src/index.ts`. `@ez-kit/data-grid-core` deliberately
  stays unmarked: it contains no React, so `createTable` and the operator/cell-type constants remain
  usable in server code.

  **`zod` is no longer imported by the published types.** `ValidateConfig`'s `{ schema }` shorthand
  was typed with `import type { ZodType } from 'zod'`, which the declaration emitter wrote into
  `dist/index.d.ts` unconditionally — so a consumer who had not installed the _optional_ peer could
  not resolve the package's types at all. The shorthand is now typed by the two members the resolver
  actually reads, exported as `ValidationSchema` and `ValidationIssue`. Every zod schema satisfies it
  structurally, so `validate: { schema: mySchema }` and `zodResolver(mySchema)` keep type-checking
  unchanged — and any validator with the same `safeParse` shape now works too.

  **Docs:** the install pages asked for three packages. The kit is the only one to install — it
  depends on the other two and re-exports their whole surface.

- fe267fa: `useDataGrid` returns the table itself. The `DataGridInstance` wrapper is gone.

  It used to return `{ table, store, subscribe, getSnapshot }`, and three of those four were the same functions already on the table:

  ```ts
  createTableStore(table) // → { subscribe: table.subscribe, getSnapshot: table.getSnapshot, … }
  createDataGridInstance(table) // → { table, store, subscribe: store.subscribe, getSnapshot: store.getSnapshot }
  // instance.subscribe === instance.store.subscribe === instance.table.subscribe
  ```

  One function under three names, twice over. The one thing the wrapper genuinely added was a frozen server snapshot for `useSyncExternalStore`, read by exactly one caller — and "the state this table started with" is a fact about the table, so it now lives there as `getInitialSnapshot()`. What was left was a wrapper whose only effect was to put every imperative call one hop further away, and to make the docs name a variable `table` that was not the table.

  ```ts
  // before
  const grid = useDataGrid({ data, columns })
  grid.table.setColumnVisibility({ email: false })

  // after
  const table = useDataGrid({ data, columns })
  table.setColumnVisibility({ email: false })
  ```

  **Breaking changes**
  - `useDataGrid` returns `DataTable<TRow>`; `<DataGrid table={…}>` takes one.
  - `DataGridInstance` and `TableStore` are removed, along with `instance.store`.
  - `createDataGridInstance` → `prepareDataGridTable(table)`, which seeds `table.grid` and returns the same table. Only needed when driving the compound components from a raw `createTable(...)`.
  - `useDataGridSelector(instance, sel)` → `useDataGridSelector(table, sel)`; `useExtractedState(instance, …)` → `useExtractedState(table, …)`.
  - `useDataGridInstance()` is removed — with the wrapper gone it was `useDataGridTable()` under another name.

  **What this costs.** `DataGridInstance` was a type only `useDataGrid` could produce, so passing an unprepared table to `<DataGrid>` used to be a compile error. It now typechecks, and `<DataGrid>` checks for it in development instead, naming the fix rather than crashing on a missing property.

  **New in core** — `DataTable.getInitialSnapshot()`, the frozen construction-time snapshot beside the existing `subscribe` / `getSnapshot`.

- ed0250e: `DataGridDefaultOptions` accepts `boolean` for `creating` / `editing` / `deleting`.

  The boolean arm reached the instance config in the previous release but not the defaults layer,
  where the three write features are re-declared to make their handler optional — and the
  re-declaration dropped it. So `defaults: { sorting: false }` compiled and
  `defaults: { deleting: false }` did not, leaving an app-wide defaults layer no way to switch a
  write feature off for a subtree without restating its settings.

- ed0250e: **Breaking:** `DATA_GRID_DEFAULTS` is keyed by the option path it defaults.

  The infinite-scroll tuning sat under `DATA_GRID_DEFAULTS.infinite.trigger` while the option it
  defaults is `pagination.trigger` — and the constant exists precisely so a consumer can read a
  default rather than restate it, which it cannot do if its shape is not the config's shape. Those
  values moved to `DATA_GRID_DEFAULTS.pagination.trigger` / `.pagination.threshold`.

  The Defaults page also listed 10 of the 14 values; `pagination.pageSizeOptions`, `variant`,
  `siblings` and `boundaries` are now in the table.

  `enabled` — on every feature config via `FeatureToggle`, documented on only the three write
  features — is now a row in each feature's option table.

- 1f19a95: Gate what leaves the grid while a query draft is pending (`deferredApply`).

  With `deferredApply: true` the live `sorting` / `columnFilters` / `globalFilter` slices hold the
  draft the user is composing, while `state.applied` holds the query the consumer last saw. The
  `onStateChange` funnel now substitutes the applied snapshot over those three axes before emitting
  and stays silent entirely when the substituted snapshot is unchanged — so draft edits emit nothing
  (neither `onStateChange` nor the per-feature `sorting.onChange` / `filtering.onChange` /
  `globalFiltering.onChange`), `draft.apply()` emits exactly once, and a page change while dirty
  carries the applied query rather than the draft. With `deferredApply` off, behaviour is unchanged.

  **Breaking:** `onStateChange` now receives the **resolved** `TableState` instead of an
  `Updater<TableState>`. Passing the raw updater through would hand the consumer a function that
  recomputes from _their_ state and reintroduces the draft. Migrate by dropping the unwrap:

  ```diff
  -onStateChange: (updater) => setTableState((prev) => (typeof updater === 'function' ? updater(prev as TableState) : updater))
  +onStateChange: (state) => setTableState(state)
  ```

- 86e6363: Add `deferredApply`: sorting, column filters and global search accumulate as a draft and reach the
  consumer as a **single** state change when the user applies them, instead of one request per
  keystroke. Requires `manual: true` on `sorting` or `filtering` — the grid throws at construction
  otherwise, because deferring a query the browser answers locally would only add a click.
  - `table.draft` — `get()`, `set()`, `isDirty()`, `getPendingCount()`, `apply()`, `reset()`,
    `resetAxis(axis)`. The draft is grid-owned: seed it with `initialState.draft`, read it through the
    API, and keep the three deferred axes out of the controlled `state` prop.
  - `apply()` emits once, resets `pageIndex` to `0` and clears the row selection in that same state
    change; applying a clean draft is a no-op.
  - Pagination is **not** deferred — a page change stays immediate and carries the applied query.
  - All three UI kits (`shadcn`, `heroui`, `native`) render a `DraftBar` in the action bar they already
    share with selection. While a draft is pending it owns the bar and the selection section collapses
    to a non-interactive count chip. <kbd>Enter</kbd> in a column filter or the search box applies the
    whole draft.

  **Breaking:** `onStateChange` now receives the **resolved** `TableState` instead of an
  `Updater<TableState>` — see the accompanying changeset for the migration.

  **Breaking:** `DraftBarProps` gained a required `variant` prop (`'floating' | 'inline'`), so the
  draft section always renders in the same mode as the selection section of the shared bar. It ships
  for the first time in this release, so no published consumer is affected; only a UI kit built
  against a pre-release copy of the contract needs the new prop.

- ed0250e: **Breaking:** deleting is a namespace on the table, like creating and editing.

  `table.creating.commit()`, `table.editing.cancel()` and `table.draft.apply()` were namespaces;
  deleting was eight flat methods on the table root, spelling one concept in a second vocabulary and
  putting eight names into the completion list for `table.`.

  ```ts
  table.deleteRow(id)        → table.deleting.delete(id)
  table.requestDeleteRow(id) → table.deleting.request(id)
  table.confirmDeleteRow()   → table.deleting.confirm()
  table.cancelDeleteRow()    → table.deleting.cancel()
  table.deleteRows(ids)      → table.deleting.bulk.delete(ids)
  table.requestBulkDelete()  → table.deleting.bulk.request()
  table.confirmBulkDelete()  → table.deleting.bulk.confirm()
  table.cancelBulkDelete()   → table.deleting.bulk.cancel()
  ```

  Behaviour is unchanged; only the spelling moves.

- ed0250e: **Breaking:** the `@ez-kit/data-grid-react/cell-types` sub-export is gone. Everything it held —
  `baseCellTypes`, `textCellType`, `numberCellType`, `booleanCellType`, `formatNumber`,
  `truncateText` and the eight cell-config types — is now exported from the package root.

  ```diff
  - import { baseCellTypes } from '@ez-kit/data-grid-react/cell-types'
  + import { baseCellTypes } from '@ez-kit/data-grid-react'
  ```

  One entry point instead of two. A kit already imports the root module for `defineCellType` and
  the DI primitives, so reaching the base it extends through a second specifier bought nothing but
  a second thing to know about — and the sub-export was never listed as public surface, so the
  only way to discover it was to notice it in a docs code sample.

  The package is `sideEffects`-free apart from its CSS, so a consumer that never names
  `baseCellTypes` still does not ship it. Merging the two entries grows the root bundle by ~1 kB
  gzipped for consumers that do use it; the root size budget is unchanged at 50 kB and the build
  now measures 44 kB against it.

- ed0250e: **Breaking:** the `link` cell type takes a config, and no longer forces a new tab.

  It was the one cell type of nine with no config: the anchor's text was always the raw URL and the
  target was always `_blank`. "Customer name, linking to `/customers/:id`, in this tab" — the
  ordinary case — had to abandon the cell type and write a `cell.component`.

  ```ts
  { accessorKey: 'customerId', cell: { type: 'link', config: { href: '/customers/{value}', label: 'Open' } } }
  ```

  `LinkCellConfig` carries `label` (fixed anchor text), `href` (a URL template whose `{value}` token
  is replaced by the URL-encoded cell value — the token is required by the type, so a template that
  would point every row at the same page does not compile) and `target`. All plain values, no
  callbacks: a cell type's config lives in the kit's row-agnostic registry, so a callback declared
  there would arrive with `row: unknown` and every call site would open with a cast. Anchor text or a
  URL built from **another field** belongs in `cell.component`, which sees the row's real type.

  **The default target is now `'_self'`** — a grid links inside its own app far more often than out
  of it. Pass `target: '_blank'` to restore the old behaviour; `rel="noreferrer"` is still applied
  whenever the target is `_blank`.

- ed0250e: Add custom per-row actions: `rowActions.actions`

  Bulk actions were already extensible through `selection.panel.actions`, but the per-row actions
  column was closed — a "Duplicate" or "Send invoice" could only be added by replacing `ActionsCell`
  grid-wide (reimplementing edit / delete / pin from scratch) or by adding a second column of buttons,
  leaving the row with two action groups. `rowActions.actions` closes that asymmetry:

  ```tsx
  rowActions={{
  	actions: ({ row }) => [
  		{ id: 'duplicate', label: 'Duplicate', onSelect: () => duplicate(row.original) },
  	],
  }}
  ```

  The callback runs per row, so a row's entries can depend on the row. Custom entries live in the
  overflow menu under both variants — with `variant: 'menu'` there is only the one menu, and with
  `variant: 'inline'` they join the menu that already carries the pin actions, so the column grows by
  one trigger rather than one button per action. The actions column is now injected for a grid whose
  only per-row action is a custom one.

  **Breaking for UI kit authors:** `GridMenuItem.icon` changed from `GridMenuIcon` to
  `GridMenuIcon | undefined`. The built-in glyph names describe grid affordances (edit / delete /
  pin / sort / hide) and an application action such as "Duplicate" has no honest member of that set,
  so an entry may now carry none and render label-only. `GridMenuIcon` itself is unchanged — the
  closed set stays closed.

  Any kit that indexes its icon map with `item.icon` stops compiling and needs a guard:

  ```diff
  -{GRID_MENU_ICONS[item.icon]}
  +{item.icon && GRID_MENU_ICONS[item.icon]}
  ```

  Both first-party kits are already updated. Every entry the grid itself builds still sets `icon`
  unconditionally, so only consumer-supplied row actions ever omit it — render an icon-less entry
  with the glyph's space reserved so its label stays aligned with its siblings.

- 1f068e5: Merge row pinning into the row actions column and add `rowActions.variant`

  **Breaking:** the `__row_pin__` system column is gone. Its menu now lives in the
  `__actions__` column beside edit and delete, so enabling `pinning.row` alone is
  enough to get that column. `ROW_PIN_COLUMN_ID` and `ROW_PINNING_KEY` are no longer
  exported.

  The actions column also carries an explicit width derived from the number of actions
  it renders. It previously had none and fell back to TanStack's 150px default — wide
  enough to leave a visibly empty column next to one icon button.

  **New:** `rowActions: { variant: 'inline' | 'menu' }`. `inline` (default) renders one
  icon button per action side by side; `menu` collapses them into a single overflow
  menu. Save / cancel stay inline while a row is in inline edit mode either way.

  **Kit contract:** the `pinning` component group is replaced by `row-actions`, which
  owns `ActionsCell` (moved out of `editing`) and the new item-driven `RowActionsMenu`
  (replacing `RowPinMenu`). Kits register `'row-actions': { ActionsCell, RowActionsMenu }`.

- 9707040: Collapse the duplicated menu and row-action components into one of each. **Breaking** for
  anyone shipping a custom UI kit.

  **Three slots removed, one added.** `ColumnMenu`, `RowActionsMenu` and `CreatingActionsCell`
  are gone; `core.Menu` replaces the first two. The contract is now 38 injectable components
  instead of 40.
  - `core.Menu` (`GridMenuProps`) renders both the column header menu and the row actions menu.
    It takes `variant` (`GridMenuVariant.Column | .Row` — the only thing that differed), plus
    `sections: GridMenuSection[]` of `GridMenuItem`s. Each item names its glyph semantically via
    `GridMenuIcon`, so a kit keeps one icon map for every menu instead of one per menu.
  - `row-actions.ActionsCell` now covers the creating row too. `ActionsCellProps` became a
    discriminated union on `RowActionsMode` (`Idle` / `Editing` / `Creating`), so each state
    carries exactly the callbacks it can use. `Creating` takes `canCancel` where the old
    `CreatingActionsCell` took `isPinRow`.
  - The wording and grouping of the column menu ("Asc", "Pin Left", the "Sorting" / "Pin"
    headings) moved into `buildColumnMenuSections`, exported alongside `ColumnActionId` — it is
    content, identical across kits, and it previously lived in each kit separately.

  The heroui kit now renders the sections as real `Dropdown.Section`s with a `Header`, so its
  column menu carries the same "Sorting" / "Pin" headings shadcn always had — previously it
  flattened everything into one list. Each section also gets a `group` role named by its heading.

  Removed types: `ColumnMenuProps`, `ColumnMenuSections`, `ColPinSection`, `ColSortSection`,
  `ColVisibilitySection`, `RowActionsMenuProps`, `RowActionItem`, `CreatingActionsCellProps`.

- ed0250e: **Breaking:** validation timing has one spelling per level, and the per-column one moves under its feature.

  `validateOn` could be written three ways: `editing.validateOn`, `editing.validate.validateOn` (only
  reachable when `validate` was the `{ schema }` form, and silently the winner of the two), and
  `column.validateOn` at the column root. So adopting a zod schema from another example quietly
  re-timed the whole form, and the one per-column setting that configures `editing` / `creating` sat
  outside them while `component` and `description` sat inside.

  ```ts
  // before
  editing: { validateOn: 'blur', validate: { schema, validateOn: 'change' } }   // 'change' won
  { accessorKey: 'email', validateOn: 'blur' }

  // after
  editing: { validateOn: 'blur', validate: { schema } }
  { accessorKey: 'email', editing: { validateOn: 'blur' } }
  ```

  - `ValidateConfig`'s `{ schema }` arm no longer carries `validateOn` / `validateDebounceMs`.
  - `ColumnEditingConfig` and `ColumnCreatingConfig` gain them; `ColumnDef` and `ColumnMeta` lose the
    root-level pair. A column's `creating.validateOn` falls back to its `editing.validateOn`, the
    same way `creating.component` falls back to `editing.component`.

- ed0250e: **Breaking:** the visibility and fallback features are spelled one way, not two.

  The config option was renamed `columnVisibility → visibility` in the previous release, but the
  UI-kit contract kept the old vocabulary: a kit author wrote `visibility: true` and then looked for
  `visibility` in `FullGridComponents`, where the tier was `'column-visibility'`. Same for
  `fallbacks`, whose tier was `'fallback-states'`.

  | before                             | after                        |
  | ---------------------------------- | ---------------------------- |
  | `GridFeature.ColumnVisibility`     | `GridFeature.Visibility`     |
  | tier key `'column-visibility'`     | `'visibility'`               |
  | `GridColumnVisibilityComponents`   | `GridVisibilityComponents`   |
  | `ColumnVisibilityMenu` slot        | `VisibilityMenu`             |
  | `ColumnVisibilityMenuProps`        | `VisibilityMenuProps`        |
  | `DataGrid.ColumnVisibilityTrigger` | `DataGrid.VisibilityTrigger` |
  | `GridFeature.FallbackStates`       | `GridFeature.Fallbacks`      |
  | tier key `'fallback-states'`       | `'fallbacks'`                |
  | `GridFallbackStateComponents`      | `GridFallbackComponents`     |

- ed0250e: **Breaking:** one word per concept across the option surface.

  **"Supply your own renderer" is `component`.** Five column slots already said `component`;
  `expanding.renderExpanded` and `fallbacks.{loading,empty,noResults}.content` said two other
  things. They are now `expanding.component` and `fallbacks.*.component`.

  **"The values this column can take" is `items`.** `cell.config.items` (select, badge) and
  `filtering.options` were the same list under two names on the same column — and `options` is the
  word this config already spends on everything you configure. `column.filtering.options` is now
  `column.filtering.items`, the kit prop `MultiSelectFilterProps.options` is `items`, and
  `MultiSelectOption` is `FilterItem` (`SelectItem` plus the faceted `count`).

  **Bounds are `min` / `max`.** `DateCellConfig.minValue` / `maxValue` — React-Aria's vocabulary,
  sitting next to `ProgressCellConfig.max` and `ColumnWidthDef.min` / `max` — are now `min` / `max`.

  **`aria-label` is `aria-label`.** `ClearFiltersButtonComponentProps` and the
  `<DataGrid.ClearFiltersButton>` prop spelled it `ariaLabel` while `GridMenuProps` and `ButtonProps`
  used the React spelling. Now all of them use `'aria-label'`.

  **`ActionsCellProps` carries a `state`, not a `mode`.** `RowActionsMode` named a row's current
  state, not what the feature does, and collided in autocomplete with `RowActionsVariant` two lines
  away. It is `ActionsCellState`, and the prop is `state`.

  **`selection.bar.onClear` is `selection.bar.clear`.** Every other `on*` in this API notifies; this
  one _replaces_ the bar's clear behaviour. The name now says so.

  **Type-name suffixes.** `ConfirmationOptions` → `ConfirmationConfig`, `BulkConfirmationOptions` →
  `BulkConfirmationConfig`, `RowVirtualOptions` → `RowVirtualizationConfig`,
  `ColumnPinningFeatureConfig` → `ColumnPinningConfig`, `VisibilityUIConfig` →
  `ReactVisibilityConfig` (matching `ReactSortingConfig` and the rest).

- d825988: Let `DataGridOptionsProvider` and `createDataGrid({ defaultOptions })` describe writes.

  `creating`, `editing` and `deleting` previously could not appear in a defaults layer at all: they
  inherit `onSave` / `onDelete` as **required** fields from the instance config type, so a shared
  default had to supply a handler it cannot have. `DataGridDefaultOptions` now relaxes exactly those
  handlers, letting `creating: { mode: 'modal' }` or `deleting: { confirmation: … }` be set once for
  a whole app.

  A write feature is now enabled by its handler rather than by its presence in the merged options: a
  grid that supplies no `onSave` / `onDelete` resolves the feature away instead of rendering a trigger
  whose commit would call `undefined`. Grids that pass their write config inline are unaffected — the
  handler is right there.

- abaa123: **Breaking:** the page-size selector is now configured through `pagination.pageSizeOptions` instead of the separate `pageSizer` prop, and the `PageSizerConfig` type is gone.

  The selector never had state of its own — it reads `pagination.pageSize` and calls `table.setPageSize` — so its option list belonged next to the value it drives. Keeping it apart also made invalid combinations representable (`pagination: false` or `mode: 'infinite'` alongside a `pageSizer`), which the merged option rules out: `pageSizeOptions` is page-based mode only and is ignored under `mode: 'infinite'`.

  ```diff
  -<DataGrid data={data} columns={columns} pagination={{ pageSize: 10 }} pageSizer={{ items: [5, 10, 25] }} />
  +<DataGrid data={data} columns={columns} pagination={{ pageSize: 10, pageSizeOptions: [5, 10, 25] }} />
  ```

- 79a6f4c: **Breaking:** `defineColumns` is renamed to `createColumns`. The signature and behaviour are unchanged — only the name differs, and there is no compatibility re-export.

  ```diff
  -import { defineColumns } from '@ez-kit/data-grid-react'
  +import { createColumns } from '@ez-kit/data-grid-react'

  -const columns = defineColumns<User>([{ accessorKey: 'name', header: 'Name' }])
  +const columns = createColumns<User>([{ accessorKey: 'name', header: 'Name' }])
  ```

  `define*` is a Vue/Vite idiom (`defineConfig`, `defineComponent`); the React ecosystem — and the rest of this package's own surface (`createTable`, `createColumnHelper`) — uses `create*`. The helper now matches its neighbours.

- ed0250e: **Breaking:** the table-level column-hiding option is renamed `columnVisibility` → `visibility`, so
  it matches its column-level counterpart. It was the only feature option whose table-level and
  column-level names differed, which meant autocompleting `visibility` on the grid config found
  nothing. There is no compat alias — the old name is gone.

  ```diff
    <DataGrid
      data={data}
      columns={columns}
  -   columnVisibility={{ toolbar: true }}
  +   visibility={{ toolbar: true }}
    />
  ```

  Types renamed to match: `ColumnVisibilityConfig` → `VisibilityConfig` (`@ez-kit/data-grid-core`),
  `ColumnVisibilityUIConfig` → `VisibilityUIConfig` (`@ez-kit/data-grid-react`). The resolved-options
  field `grid.columnVisibility` is now `grid.visibility`.

  The TanStack **state** slice is unaffected: `state.columnVisibility`,
  `initialState.columnVisibility` and `onStateChange`'s `columnVisibility` key keep their names, as do
  `DataGrid.ColumnVisibilityTrigger` and the kits' `ColumnVisibilityMenu` component contract.

- ed0250e: **Breaking:** a custom row action's `icon` is a named glyph or your own element, never a bare string.

  `RowActionItem.icon` was `string` while the vocabulary the kits map is closed, so `icon: 'copy'`
  compiled, ran, and rendered a label with no glyph and no error anywhere — the closed set lived in
  the React package and the type a consumer writes against lived in core.
  - `GridMenuIcon` and `isGridMenuIcon` move to `@ez-kit/data-grid-core` (still re-exported from the
    React package, so kit imports are unchanged). It is a semantic vocabulary, not a React value.
  - `RowActionItem<TNode>` / `RowActionsConfig<TRow, TNode>` take the adapter's node type, the same
    parameter `ColumnRenderer` and `ExpandingConfig` take. React binds it to `ReactElement` via
    `ReactRowActionsConfig`, which `useDataGrid` uses.
  - So `icon: 'delete'` autocompletes, `icon: <Copy />` works for an action the set has no honest
    name for, and `icon: 'copy'` is a compile error.

  `GridMenuItem.icon` widens to `GridMenuIcon | ReactElement` to match; kits render it through the
  new `renderGridMenuIcon` helper in their own `blocks/icons.tsx`.

- ed0250e: **Breaking:** `selection.panel` → `selection.bar`, and one name for the action bar's render mode.

  One concept had two nouns: the option was `panel` (`SelectionPanelConfig`, `SelectionPanelVariant`)
  while the component, the compound member, the kit contract and the docs page were all `bar`
  (`SelectionBar`, `DataGrid.SelectionBar`, `SelectionBarProps`). Searching for "panel" found
  `FilterPanel`, which is something else entirely; searching for "bar" found no option.
  - `selection.panel` → `selection.bar`
  - `SelectionPanelConfig` → `SelectionBarConfig`, `SelectionPanelCallbackArgs` → `SelectionBarCallbackArgs`
  - `SelectionPanelVariant` → `ActionBarVariant` — the selection section and the pending-draft
    section are one bar with two contents, and both already read this single value

  `selection.bar` is now purely presentational (`variant`, `onClear`, `actions`). Its Delete button
  is `deleting.bulk` — see the accompanying changeset.

- ed0250e: `selection.multiple` is now `selection.multi`, and it finally does something.

  The option was declared on `SelectionConfig` and documented as "Set `false` to allow only one
  selected row", but nothing ever read it: TanStack defaults `enableMultiRowSelection` to `true`,
  so a grid configured for single selection kept accumulating rows. `selection: { multi: false }`
  now emits `enableMultiRowSelection: false`, so selecting a row clears the previous one, and the
  React layer renders no select-all checkbox in the selection column's header — there is nothing
  for it to select.

  Renamed at the same time to match `sorting.multi`: "more than one of this feature at a time" is
  one concept and now spells the same way across the config.

  ```diff
  - selection={{ multiple: false }}
  + selection={{ multi: false }}
  ```

- ed0250e: Align `SelectionPanelVariant` with the repo's closed-set convention and resolve `filtering.variant` to its documented default.

  `SelectionPanelVariant` is now a PascalCase `const` object plus a same-named union derived from it — the shape every other closed set in these packages already uses (`PaginationVariant`, `RowActionsMode`, `ColumnAlign`, …) — and it is exported from the package root. `SelectionBarProps.variant` and `DraftBarProps.variant` reference it instead of re-spelling `'floating' | 'inline'`. The internal `SELECTION_PANEL_VARIANT` const is gone; the bare strings stay valid, so no consumer has to import anything.

  `filtering.variant` now falls back to `DATA_GRID_DEFAULTS.filtering.variant` (`'inline'`) during resolution, and `ResolvedGridOptions.filtering.variant` is required. Previously `useGridOptions().filtering.variant` returned `undefined` unless the option was set explicitly, so a custom header switching on it hit no branch.

- ed0250e: Export the types every documented signature already names.

  `selection.onChange` is typed `(rowSelection: RowSelectionState, …)`, `pinning.column.onChange`
  takes a `ColumnPinningState`, `visibility.onChange` a `VisibilityState` — and none of the six
  TanStack slice types were re-exported, so lifting a handler out of the JSX meant adding
  `@tanstack/table-core` as a second dependency, which is precisely what this package and every kit
  built on it promise you never need. `RowSelectionState`, `ExpandedState`, `ColumnPinningState`,
  `RowPinningState`, `ColumnSizingState` and `VisibilityState` now sit beside `ColumnFiltersState`
  and `PaginationState`.

  `CreatingApi`, `EditingApi` and the new `DeletingApi` / `BulkDeletingApi` are exported too, so a
  helper that takes `table.creating` can name its parameter.

  The Core (advanced) docs page claimed core exported eight state types plus `FilterFn` and
  `CellTypeDefinition`. Nine of the ten did not exist there; the table now says what core actually
  has and where the rest live.

- ed0250e: A column's cell value is typed from its `accessorKey`.

  It used to be `unknown` everywhere, on every column, even one whose `accessorKey` named a
  `number` field — and there was no route in the public API to a typed value. The documentation
  worked around its own API: `cellClassName`'s JSDoc example was written `Number(value) < 0`
  because `value < 0` did not compile.

  Now it does:

  ```ts
  // on a row of { total: number }
  { accessorKey: 'total', cellClassName: ({ value }) => (value < 0 ? 'text-red-600' : undefined) }
  ```

  The value reaches all three slots that carry one — `cell.component`, `cellClassName` and
  `creating.defaultValue`. Seeding a `boolean` column with `creating: { defaultValue: 'yes' }` is
  now a compile error rather than a runtime surprise.

  `ColumnDef` is a union with one member per field of the row, so TypeScript picks the member from
  the literal `accessorKey`. `useDataGrid({ data, columns })` still infers the row type from `data`
  alone, inline column arrays included — no new type parameter was added, and none is needed at a
  call site.

  **Computed columns.** A column that derives its value with `accessorFn` instead of naming a
  field still gets `value: unknown` when written as a plain object — a union member has no
  inference variable to bind that function's return type to. The column helper's new generic
  `computed` method does, and infers the value type from the function you pass:

  ```ts
  const col = createColumnHelper<Order>()

  col.computed({
  	id: 'total',
  	accessorFn: (row) => row.price * row.qty, // value: number
  	cellClassName: ({ value }) => (value > 1000 ? 'font-semibold' : undefined),
  })
  ```

  It requires an `id`, since a column with no `accessorKey` has nothing else to derive one from.

  ### Migrating

  Code that worked around the old `unknown` needs the workaround removed:
  - **Explicit `unknown` annotations must go.** `({ value }: { value: unknown }) => …` on a
    `cellClassName` or `cell.component` is now a type error, because the parameter is no longer
    `unknown`. Drop the annotation and let it be inferred.
  - **Casts and coercions are now unnecessary.** `Number(value)`, `String(value)` and
    `value as number` still compile on an `accessorKey` column, but they no longer do anything;
    `@typescript-eslint/no-unnecessary-type-conversion` will flag them.

  Neither applies to cell-type renderers registered through `cellTypes`, or to the
  `<DataGrid.Cell>` render slot. Those render whichever column they are given, so their value is
  genuinely erased and stays `unknown`.

- a166bc0: Public API audit: fix two runtime breaks, make the compound components actually composable, and
  settle the naming conventions before 1.0. Contains breaking changes.

  **Fixed**
  - `createDataGrid` no longer drops compound members. The factory copied them by hand and had
    fallen five behind, while `as typeof DataGrid` typed them as present — so `<DataGrid.SelectionBar />`,
    `.DraftBar`, `.SortTrigger`, `.GlobalFilterInput` and `.ColumnVisibilityTrigger` from a kit were
    `undefined` at runtime with no compile error.
  - `rowActions.variant` is usable. It was a TS `enum`, so the documented `variant: 'menu'` did not
    compile, and the enum was not exported from the adapter or the kits — leaving no way to write
    the value at all.
  - `column.filtering: false` now sets `enableColumnFilter: false`, so `column.getCanFilter()` agrees
    with the config. It previously reached only `meta`, and any consumer-built control reading the
    TanStack API saw the wrong answer.

  **Breaking**
  - Closed sets are `const` objects plus same-named string unions instead of `enum`s
    (`RowActionsVariant`, `RowActionsMode`, `RowActionId`, `GridFeature`, `GridMenuIcon`,
    `GridMenuVariant`, `ColumnActionId`, `BetweenBranch`). `X.Member` still works as a value and `X`
    still works as a type; a bare string is now assignable too. `PaginationVariants` is renamed to
    `PaginationVariant` for the same shape.
  - `variant` now always means presentation and `mode` always means behaviour:
    `creating.mode` → `creating.variant`, `editing.mode` → `editing.variant`,
    `expanding.variant` → `expanding.mode` (`ExpandingVariant` → `ExpandingMode`).
  - Raw TanStack pass-throughs are gone from `ColumnDef` — each duplicated an ez-kit alias:
    `enableColumnFilter` → `filtering: false`, `enableGlobalFilter` → `globalFilter: false`,
    `enableHiding` → `visibility: true`, `enableResizing` → the new `resizing: false`.
  - `sorting.toolbar` moved from the headless `SortingConfig` to `ReactSortingConfig`, joining
    `globalFiltering.toolbar` and `columnVisibility.toolbar` in the layer that reads it.
  - `TableConfig.columnVisibility` is `boolean` rather than `boolean | object`, which had let any
    misspelled key through unchecked.
  - The internal `Symbol()` keys (`SORTING_KEY`, `VIRTUALIZED_KEY`, `FALLBACKS_KEY`, …) are no longer
    exported. They carry normalized config on the table instance and were never usable API.
  - Under an options provider, `feature: true` at a call site no longer wipes a defaulted config
    object. Both spellings mean "enabled", so the config survives; `false` still turns it off.

  **Added**
  - `<DataGrid.Table>` and `<DataGrid.Body>` accept `children`, as nodes or a render function over
    the live table. The compound members were exported but not composable — `Table` rendered its own
    header and body, `Body` its own rows, and neither took props.
  - `<DataGrid.Toolbar>` accepts `left` / `right`, which append to the auto-mounted controls instead
    of replacing them. Previously `children` was the only hatch and it replaced the whole bar.
  - `<DataGrid.Header />` resolves `stickyHeader` from the grid option, so it works placed by hand.
  - `column.header` / `column.footer` accept a render function. The renderer path always worked via
    `flexRender`; only the `string` type forbade it.
  - The adapter re-exports the whole of `@ez-kit/data-grid-core`, and the shadcn / heroui kits
    re-export the whole adapter. ~50 core types — `CellType`, `ColumnSortingConfig`, `RowActionsConfig`,
    `LoadingState`, `ACTIONS_COLUMN_ID` and more — were unreachable from a kit, which forced a second
    direct dependency just to name a type.
  - New docs page: **Composition**.

- ed0250e: **Breaking:** `editing`, `creating`, `deleting` and `rowActions` join the `boolean | Config` row.

  Every other feature on the grid config is `boolean | SomeConfig`. These four were object-only, so
  a grid under a defaults layer that had configured them app-wide could not opt out: `editing: false`
  was a compile error, and `rowActions` had no off switch at all — not `false`, not `enabled`, and
  `deepMerge` will not drop an object that came from below.

  ```ts
  createDataGrid({ defaults: { editing: { mode: 'modal' }, rowActions: { variant: 'menu' } } })
  // this grid is read-only
  useDataGrid({ data, columns, editing: false, rowActions: false })
  ```

  `rowActions: false` suppresses the actions column outright, built-in edit / delete / pin
  affordances included. `RowActionsConfig` also gains `FeatureToggle`, so `{ enabled: false }` works
  where the settings must survive but the feature must not. `true` on the three write features means
  "yes, this grid too" over a defaults layer; without a resolved handler the feature still resolves
  away rather than mounting a trigger that would throw on commit.

### Patch Changes

- ed0250e: Docs: the `editing/**` section and `cells/cell-types.mdx` documented an API that does not exist.

  `meta.editable`, `meta.editType`, `meta.validate`, `onCellEdit`, a `CreatingModal` `onSubmit`, a
  `'currency'` cell type, `meta.currency` / `meta.tones` / `meta.target` / `meta.rel` — none of these
  names appear anywhere in the packages. Meanwhile the real validation API (`validate`, `ValidateOn`,
  `ValidationError`, `zodResolver`) was documented nowhere at all, so the live examples on those very
  pages ran the correct API next to prose describing a different one.

  All five pages are rewritten against the real types, and the option-name test's page map now covers
  **every** page under `content/docs/data-grid/**` rather than a hand-picked subset — a new
  `everyPageIsMapped` guard fails the moment a page is added without being classified. That subset is
  why these pages could drift this far: an unmapped page was checked by nothing.

- af8d6a1: Fix pinned columns coming unstuck near the end of horizontal scroll.

  The rows carry the column grid while the table around them is a block box, so it took
  the scrollport's width and the grid tracks overflowed it. A sticky cell is clamped to
  its containing block, so once the row's right edge scrolled past a left-pinned cell the
  browser dragged that cell out of view with the content — leaving only the pin shadow
  behind. The table box is now floored at the summed column widths via a new
  `--dg-table-min-width` variable.

- 1f068e5: Fix `globalFiltering.onChange` never firing, which silently disabled server-side global search.

  The React layer splits `globalFiltering` into a UI half (`placeholder`, `debounce`, `toolbar`) and a headless half handed to the core. That split rebuilt the core config from an allowlist of `fn` / `fns`, so `onChange` was dropped — and with neither `fn` nor `fns` present it collapsed to `true`, leaving the core with no config object at all. A grid wired for `manual` filtering therefore never learned that the search box had changed, and the server was never re-queried.

  The split now strips the three UI fields and passes everything else through, so any current or future headless option survives it.

- 1f068e5: Stop controlled-state syncing from updating subscribed components during render.

  `useDataGrid` mirrors the controlled `state` prop into the store from its render body — it has to, so that the same render reads the new values. But that write also notified subscribers, so a child like `PageSizer`, `GlobalFilterInput` or `Body` had its `useSyncExternalStore` callback run while the parent was still rendering, and React reported `Cannot update a component while rendering a different component` on every controlled grid.

  The write is now silent and the notification is flushed from a layout effect, before paint. Children re-render within the same pass and read the fresh snapshot directly, so nothing lags; the flush only exists to wake a subscriber that bailed out of the pass.

  Core gains two additions for this: `syncControlledState` takes an optional `{ silent }`, and `DataTable.notifyStateSubscribers()` flushes a silent write. Both default to the previous behaviour.

- 1f068e5: Fix a column that is both pinned and resizable losing its pinning.

  `[data-slot='th'][data-resizable='true']` set `position: relative` for the resize handle, and being declared after the pinning rule at equal specificity it overrode the `position: sticky` that pinning relies on. The header then took its pin offset as a plain relative shift, sliding over the next column instead of sticking. The rule now skips pinned headers — `sticky` already positions the handle just as well.

- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [fe267fa]
- Updated dependencies [fe267fa]
- Updated dependencies [7131953]
- Updated dependencies [fe267fa]
- Updated dependencies [ed0250e]
- Updated dependencies [f92d88b]
- Updated dependencies [a132c57]
- Updated dependencies [a132c57]
- Updated dependencies [2f7c40d]
- Updated dependencies [d709ff3]
- Updated dependencies [a132c57]
- Updated dependencies [d709ff3]
- Updated dependencies [d709ff3]
- Updated dependencies [fe267fa]
- Updated dependencies [d709ff3]
- Updated dependencies [a132c57]
- Updated dependencies [fe267fa]
- Updated dependencies [1f19a95]
- Updated dependencies [86e6363]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [1f068e5]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [1f068e5]
- Updated dependencies [79a6f4c]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [a166bc0]
- Updated dependencies [ed0250e]
  - @ez-kit/data-grid-core@0.2.0

## 0.1.1

### Patch Changes

- 904d9df: Clamp `pageIndex` to the last valid page when a manual-pagination `rowCount` shrinks under the user.

  TanStack disables `autoResetPageIndex` under `manual: true`, so a server total that narrowed (e.g. a filter cutting 500 rows to 5 while the user sat on page 3) left `pageIndex` stranded past the end: the footer read `0–0 of 5` while all 5 rows were actually on screen. `useDataGrid` now clamps the index via `setPageIndex` — i.e. through the normal `onChange` / `onStateChange` controlled flow — so the footer reads `1–5 of 5`.

  Only an actual shrink of a trusted `rowCount` clamps: the first total observed is left alone, since with the usual `rowCount: data?.rowCount ?? 0` the initial `0` means "not loaded yet" and clamping it would reset a deep-linked page mid-fetch. An unknown total is never clamped either.

  Known limitation: because the first total never clamps, a deep link straight to a page that is already out of range (mount at `pageIndex: 3`, total then resolves to 5 rows) is left as-is — the server returns no rows for it and the footer reads `0–0 of 5`, which matches the empty screen. Clamping that case would need to distinguish a first _real_ total from a `keepPreviousData` placeholder.

  The clamp lands after commit, so the render in which `rowCount` shrinks still paints the pre-clamp page for one frame. That frame shows the same honest `0–0 of 5` the footer displays today, never an inverted range.

- 6cf77ea: Fix: the pagination footer is now hidden entirely on a known-empty grid — a client-side grid with no rows, or a server-paginated grid reporting `rowCount: 0` / `pageCount: 0`. Previously the variants disagreed on the same empty table: `compact` claimed `Page 1` (asserting a page exists) while `simple` showed `0–0 of 0`. A trusted zero total means there is nothing to paginate, so the empty/no-results state now stands alone across all variants. An _unknown_ total (a manual grid given neither count) is unaffected and still renders `Page N`.

## 0.1.0

### Minor Changes

- 005a133: Add state-persistence utilities: `extractState(table)` reads the persistable grid slices into a JSON-safe `DataGridState`, `parseState(stored)` validates and prunes an untrusted stored value back into that shape (feed it to `useDataGrid`'s `initialState`), and the reactive `useExtractedState(grid)` hook returns the always-current extracted state for save-on-change. Storage read/write stays consumer-owned; slice selection is controlled via `keys` (default excludes `rowSelection` and `expanded`). Exposes `PERSISTABLE_STATE_KEYS` / `DEFAULT_STATE_KEYS` and the `DataGridState` / `DataGridStateOptions` / `PersistableStateKey` types.
- f81d1af: Fix infinite scroll's auto trigger in collection-rendering UI kits (HeroUI), and detect the
  bottom edge by measuring the scroll container instead of observing a sentinel row.

  The loader footer rendered a raw `<tr>` sentinel into `Tbody`. HeroUI renders `Tbody` as a
  React Aria collection, which keeps only its own `Row` children and builds them in a pass
  before the real DOM exists — so the collection dropped the whole footer, and the sentinel's
  ref resolved to a collection node rather than an element. `IntersectionObserver.observe()`
  threw and took the grid down with it; in `manual` mode the same drop silently removed the
  "Load more" button. Detection now measures the scroll container, which this package owns, so
  it no longer depends on how a kit renders rows. Infinite scroll also resolves that container
  directly rather than through `resolveScrollElement()`, which finds the first _horizontal_
  scroller (HeroUI's inner `ScrollContainer` — it grows with its content and never scrolls
  vertically, so it read as "already at the bottom" forever and broke reset-to-top).

  Two breaking changes:
  - The `data-slot="load-more-sentinel"` element is gone. Remove any styling or queries that
    target it; `data-slot="load-more-row"` is unchanged.
  - Auto detection now requires a container that actually scrolls vertically — give the grid a
    bounded height via `stickyHeader` or `--dg-table-max-height`. When the rows never overflow
    there is no edge to reach and nothing auto-loads; use `trigger: 'manual'` for that case.

- 1edda75: Replace the boolean loading state with a fully-controlled `state.loading` slice.

  **Breaking changes**
  - `state.loading` is reshaped from the old boolean form (`{ isLoading }`) into a
    React-Query-mirror slice: `{ isPending, isFetching, isError, error }`. It is **fully
    controlled** — feed every field through the controlled `state` prop (e.g. straight
    from a React Query / SWR `useQuery` result or local `useState`):
    `state: { loading: { isPending, isFetching, isError, error } }`. The grid only reads
    this slice to render (`isPending` → skeleton, `isFetching` → refetch overlay,
    `isError`/`error` → error status).
  - The grid-owned write channel is removed: `table.setFetchingStatus()`,
    `table.getIsLoading()`, and `table.setLoading()` no longer exist (no compat shim).
    There is no single-writer setter — the consumer owns the slice via the controlled prop.
  - Type export change: `LoadingState` is now `{ isPending, isFetching, isError, error }`.

- 6c179f3: Show filter operators as English text instead of icon symbols. The `symbol` field is removed from `FilterOperatorDef`, and every operator surface — the operator select (shadcn / heroui / native) and the active-filter chips — now renders `label` (`Contains`, `Greater than`, `Between`…) rather than a glyph (`⊇`, `>`, `↔`). This is a breaking change: drop `symbol` from any custom operator definition, and rely on `label` for the user-facing text.
- 146122e: Add `pagination.variant` for the page-based footer: `'numbered'` (the default), `'simple'` (prev/next + an "X–Y of N" range label) and `'compact'` (prev/next + "Page X of Y"). The option takes the `PaginationVariant` string union, so no import is needed; the exported `PaginationVariants` const object (`PaginationVariants.Simple`) is optional sugar for the same values. The variant is presentational only — paging behaviour is identical across variants and the footer position is unchanged. Load-more is not a variant; it remains `pagination: { mode: 'infinite', trigger: 'manual' }`.

  `'numbered'` keeps its existing layout in the shadcn and heroui kits — prev/next, a link per page, and the range label. Its label does change where the old one was wrong: a partial last page read `1–6 of 11` and now reads `1–10 of 11` (see the `pageSize` fix below).

  **In the native kit the `'numbered'` footer changes shape**: it previously rendered `«  ‹  1 / 5  ›  »` and now renders the range label plus a button per page (`«  ‹  1–10 of 50  1 2 3 4 5  ›  »`), matching the other kits and the variant's name. Pass `variant: 'compact'` for a footer close to the old native default.

  Breaking for custom `Pagination` components supplied via `createDataGrid({ components })`:
  - `PaginationProps.variant` (`PaginationVariant`) and `PaginationProps.pageSize` (`number`) are new **required** props.
  - `PaginationProps.pageCount` is now **optional** (`number | undefined`). It is `undefined` when the total is genuinely unknown — a manually paginated grid given neither `rowCount` nor `pageCount`. Previously the core `-1` sentinel leaked through and rendered verbatim (`"Page 1 of -1"`).
  - `PaginationProps.rowCount` is now `undefined` whenever the total is unknown, instead of echoing the loaded page length. It is no longer inferred from `getRowCount()` under `manualPagination`, which produced inverted ranges such as `"21–10 of 10"`.
  - `pageSize` is passed through from the table state rather than derived as `ceil(rowCount / pageCount)`, which was wrong on a partial last page (11 rows at `pageSize: 10` produced `"1–6 of 11"`).

  Core now exports `UNKNOWN_PAGE_COUNT` (the `-1` sentinel it hands to TanStack), and the React package exports `buildPaginationLabel` — the shared footer-label rule every UI kit renders.

- 1edda75: Re-export the TanStack `SortingState`, `ColumnFiltersState`, and `PaginationState` types from `@ez-kit/data-grid-react`. These are the value types delivered to the manual server-side `sorting.onChange` / `filtering.onChange` / `pagination.onChange` handlers, so consumers can type their server-data state without depending on `@tanstack/table-core` directly.

### Patch Changes

- 803b41b: Fix: manual-pagination `rowCount` / `pageCount` are now re-synced on every render instead of being frozen at the value present on first mount. Previously, feeding a reactive server total (e.g. `rowCount: q.data?.rowCount ?? 0`, which starts at `0` and updates after the first fetch — exactly the documented React Query pattern) left `getPageCount()`, the "X of N rows" display, and the next-page button stuck on the initial value. `useDataGrid` now projects the latest `pagination.rowCount` / `pagination.pageCount` into the table options, mirroring how `createTable` applies them at creation time.
- Updated dependencies [98e9b0c]
- Updated dependencies [1edda75]
- Updated dependencies [6c179f3]
- Updated dependencies [146122e]
- Updated dependencies [a449e93]
  - @ez-kit/data-grid-core@0.1.0
