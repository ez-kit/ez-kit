# @ez-kit/data-grid-heroui

## 0.18.0

### Minor Changes

- 5bf737f: Stage creates, edits and deletes independently with `batch: true`. Review changes across pages and submit them together through `batch.onApply`. New records use local previews and stay outside selection until the application supplies saved rows.

### Patch Changes

- Updated dependencies [5bf737f]
- Updated dependencies [ba0accf]
  - @ez-kit/data-grid-core@0.20.0
  - @ez-kit/data-grid-react@0.23.0

## 0.17.0

### Minor Changes

- 050a7b8: Add independent column and row virtualization. Use `virtualization={{ column: true }}` for columns, or enable both axes in the same object. Bare `virtualization` still enables rows alone. Set `row: { dynamic: true }` to measure mounted row heights. React tables expose ID-based `table.scroll` methods.

  When dragging a virtualized column with a pointer, neighboring columns move aside to preview the new order before release.

  **Breaking:** Body, Row, Header, HeaderRow, Footer and FooterRow function children now render one mounted item. Replace `({ rows }) => rows.map(…)` with `({ row }) => <DataGrid.Row row={row} />` and apply the same change to cell, header and footer iteration. Move static collection children into item callbacks. Use `<DataGrid.Cell cell={cell} />` without `row`. Table function children receive `{ table }`. The grid renders creation, pinning, loading and overlay surfaces around the items. Leaf render functions still expose their content and controls.

  For a custom row root, spread `useDataGridRow().rowProps` on the kit's row host and use `DataGrid.RowCells` for its cells. Custom kits forward the `Tfoot` ref to the section element so bottom-pinned rows sit above a sticky footer. Connected grids use the same composition API.

  [Migration guide](https://ez-kit-docs.vercel.app/docs/data-grid/layout/composition#migrate-collection-callbacks)

### Patch Changes

- Updated dependencies [050a7b8]
  - @ez-kit/data-grid-core@0.19.0
  - @ez-kit/data-grid-react@0.22.0

## 0.16.1

### Patch Changes

- Updated dependencies [b3d4acb]
  - @ez-kit/data-grid-core@0.18.0
  - @ez-kit/data-grid-react@0.21.0

## 0.16.0

### Minor Changes

- e467391: BREAKING: bulk deletion requires `deleting.bulk.onDelete`. The grid no longer falls back to calling single-row `onDelete` in a sequence. `bulk: true` is no longer accepted by the base-grid type; invalid dynamic configurations report the missing executor. Confirmation and success deselection remain unchanged; rejection preserves selection.

  Provide a batch handler, or move an intentional sequential loop into `bulk.onDelete`. Applications own reconciliation of partial successes; the grid does not interpret per-row statuses. Connected `withQuery` grids may still use `bulk: true` when the source supplies `deleteMany`, because the connector installs the executor.

### Patch Changes

- fc46ace: Require stable row IDs for connected edit and delete actions. Keep controlled page resets pending,
  suppress cross-scope placeholder data before projection, and allow explicit dataset scope keys.
  Coalesce pending deletion targets without cancelling independent deletes.

  Use prepareKey to separate generated cache identity from non-serializable transport arguments.
  Shape-changing native descriptors require an explicit selector, and structural projections must
  accept raw data when their selector is optional.

- e467391: Disable Cancel alongside Save while a modal validates or saves, and add a close control that remains available during pending work. Dismissal abandons the form session; an already-dispatched Query connector mutation continues and cannot overwrite a newer form. The same pending controls are provided by the shadcn registry adapter.
- Updated dependencies [a214b41]
- Updated dependencies [c3ec6d5]
- Updated dependencies [e467391]
- Updated dependencies [95728f9]
- Updated dependencies [d0af886]
- Updated dependencies [13fa65e]
- Updated dependencies [fc46ace]
- Updated dependencies [bc50d51]
- Updated dependencies [e467391]
- Updated dependencies [9ef8578]
- Updated dependencies [4cda640]
  - @ez-kit/data-grid-core@0.17.0
  - @ez-kit/data-grid-react@0.20.0

## 0.15.0

### Minor Changes

- 5a88fc2: Apply the configured filter debounce consistently to built-in text and single-number editors, including standard UI-kit renderers. These inputs now wait 250 ms by default outside draft mode; use `filtering.debounce: 0` for immediate commits. Global search retains its own override and otherwise inherits the table delay.

  With `draft: true`, typing updates the internal draft immediately so Apply and programmatic apply include the latest values. Enter in filter inputs or search no longer applies the query. Explicit clear/reset and operator changes cancel pending input, including same-value clears. Keyboard deletion follows typing timing. Programmatic setters, batch panel writes, discrete controls, and custom editors remain synchronous. HeroUI number filters use the control's native parsed value while preserving intermediate text; editing and creating keep their existing behavior.

### Patch Changes

- Updated dependencies [d323459]
- Updated dependencies [2e4eaa3]
- Updated dependencies [5a88fc2]
- Updated dependencies [05f0ede]
- Updated dependencies [3ea0a80]
- Updated dependencies [47c8f82]
  - @ez-kit/data-grid-react@0.19.0

## 0.14.1

### Patch Changes

- f6619f9: Add the optional `@ez-kit/data-grid-react/dnd-kit` entry and share its adapter between UI kits. Preserve existing kit adapter exports and the shadcn drag registry item while keeping drag peers optional for ordinary grids.
- Updated dependencies [f6619f9]
- Updated dependencies [f6619f9]
  - @ez-kit/data-grid-core@0.16.1
  - @ez-kit/data-grid-react@0.18.0

## 0.14.0

### Minor Changes

- 53c2de3: Update the TanStack, React, UI and documentation dependencies and refresh build and test tooling. Fix vulnerable transitive dependencies where compatible patched releases are available.

  The optional data-grid drag adapters now require `@dnd-kit/react` and `@dnd-kit/dom` ^0.5.3. Update both packages when using the HeroUI `/dnd` entry or the shadcn drag registry item.

### Patch Changes

- Updated dependencies [dc39509]
- Updated dependencies [53c2de3]
  - @ez-kit/data-grid-core@0.16.0
  - @ez-kit/data-grid-react@0.17.0

## 0.13.2

### Patch Changes

- Updated dependencies [7a74c6c]
  - @ez-kit/data-grid-core@0.15.0
  - @ez-kit/data-grid-react@0.16.0

## 0.13.1

### Patch Changes

- Updated dependencies [b744e27]
  - @ez-kit/data-grid-core@0.14.0
  - @ez-kit/data-grid-react@0.15.0

## 0.13.0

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

### Patch Changes

- Updated dependencies [8e3e38f]
- Updated dependencies [183f49e]
- Updated dependencies [14a19c8]
- Updated dependencies [6e949bf]
- Updated dependencies [4769b43]
- Updated dependencies [9c89712]
  - @ez-kit/data-grid-react@0.14.0
  - @ez-kit/data-grid-core@0.13.0

## 0.12.0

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
- Updated dependencies [47fe2ec]
- Updated dependencies [3ae915d]
- Updated dependencies [a8ed5f1]
- Updated dependencies [a8ed5f1]
- Updated dependencies [a51c741]
- Updated dependencies [0d2319a]
- Updated dependencies [f8933f0]
- Updated dependencies [2a1c815]
- Updated dependencies [34c93fe]
  - @ez-kit/data-grid-core@0.12.0
  - @ez-kit/data-grid-react@0.13.0

## 0.11.1

### Patch Changes

- Updated dependencies [197ce6f]
- Updated dependencies [bb14a78]
  - @ez-kit/data-grid-core@0.11.0
  - @ez-kit/data-grid-react@0.12.0

## 0.11.0

### Minor Changes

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

- Updated dependencies [86caca6]
- Updated dependencies [ad4ae90]
- Updated dependencies [589a883]
- Updated dependencies [86caca6]
  - @ez-kit/data-grid-react@0.11.0
  - @ez-kit/data-grid-core@0.10.0

## 0.10.0

### Minor Changes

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

- 845ad09: Add `@ez-kit/data-grid-heroui/dnd`, exporting `adapter` — the kit's drag-and-drop adapter, built on
  `@dnd-kit/react`. Pass it to `createDataGrid({ dnd: adapter })` to give a composed grid drag
  mechanics.

  `@dnd-kit/react` is an **optional** peer: a consumer who never imports the subpath installs nothing
  new, and nothing the kit root exports reaches the drag library — the root's bundle size is
  unchanged, and a test asserts both halves rather than assuming them.

  A bound adapter is driven rather than merely carried: the grid mounts its provider and commits
  drops on all three drag surfaces — rows, header cells and the column panel — which ship in this
  same release.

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

- a3c4aba: Move to HeroUI 3.2

  `@heroui/react` and `@heroui/styles` are now `^3.2.6` (peer range `^3.2.0`). From 3.2.3 HeroUI
  declares `react-aria`, `react-aria-components`, `@react-aria/ssr`, `@react-aria/utils` and
  `@internationalized/date` as **peer** dependencies rather than its own, so an application installs
  them alongside `@heroui/react`.

  Two things had to change with it. The selection checkbox now renders `Checkbox.Content` around its
  control: since 3.2 HeroUI's checkbox root is React Aria's `CheckboxField` and `Content` is its
  `CheckboxButton`, which is the element that carries `role="checkbox"` — without it a grid rendered
  no checkbox at all. And the form kit's calendar body casts its root, because 3.2 made `Calendar`
  generic over its value and selection mode while `RangeCalendar` stayed a plain component.

- 1abedfe: Render the column footer as a React Aria collection section

  `TableFooter` arrived in react-aria-components 1.18 and HeroUI made that package a peer, so
  `<tfoot>` is finally a node the collection understands. That removes the workaround it needed
  before: the kit lifted `<DataGrid.Footer>` out of the table's children, portalled it back into the
  real `<table>`, and rendered footer rows and cells as plain DOM through a context. Four parts, all
  gone. Footer cells are ordinary collection cells now, so they take part in keyboard navigation
  like body cells.

  The kit's `./core` entry drops from 40 658 to 10 522 gzipped bytes with it, because the split
  named `DataGrid.Footer` and reading one key off the compound namespace kept all 29 components.
  `Tfoot` imports `TableFooter` from `react-aria-components` directly — HeroUI does not re-export
  it, since their own `Table.Footer` is a `<div>` outside the table for pagination.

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

- Updated dependencies [0c06604]
- Updated dependencies [94a0c4d]
- Updated dependencies [00e6169]
- Updated dependencies [0e3f40c]
- Updated dependencies [e6d0171]
- Updated dependencies [22912f2]
- Updated dependencies [e859429]
- Updated dependencies [e859429]
- Updated dependencies [07111b7]
- Updated dependencies [7d999e6]
- Updated dependencies [df96bef]
- Updated dependencies [48c0028]
- Updated dependencies [ede6b9c]
- Updated dependencies [14ba3d6]
- Updated dependencies [fd8f55d]
- Updated dependencies [57def5d]
- Updated dependencies [cc18261]
- Updated dependencies [5d0bd8b]
- Updated dependencies [df96bef]
- Updated dependencies [9e8a879]
- Updated dependencies [16d63fa]
- Updated dependencies [0c06604]
- Updated dependencies [e39e8c2]
- Updated dependencies [fbfc9b9]
- Updated dependencies [6827856]
  - @ez-kit/data-grid-core@0.9.0
  - @ez-kit/data-grid-react@0.10.0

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

- c35206c: `<DataGrid.Toolbar>` accepts a `className`, with or without `children`, and the kits merge it into
  the bar's own class with `cn` — so a utility that collides with one of theirs replaces it. This is
  what lets a toolbar be re-used as the header bar of a framed grid: both kits give the bar an `mb-2`
  meant for a toolbar standing free above the table, and `mb-0` now removes it.

### Patch Changes

- f3647db: **The action bar's selection count carries `data-slot='action-bar-selection-count'` in this kit
  too.**

  The shadcn kit stamped it on the count element; heroui rendered the number as an unnamed `span`
  (inline) or `Chip` (floating), so a selector written against the slot addressed nothing here. The
  slot sits on a wrapper rather than on the `Chip` itself, because `Chip` spreads the caller's props
  and then writes its own `data-slot='chip'` over them.

  This is the class of defect `apps/docs/test/e2e-slots.test.ts` cannot see: it fails only when _no_
  package authors a slot, so one kit stamping it lets a spec pass while matching nothing in the
  other. Both kits now assert the rendered attribute in their own unit tests.

- Updated dependencies [c35206c]
- Updated dependencies [ce829bb]
- Updated dependencies [cd20119]
- Updated dependencies [e047016]
- Updated dependencies [7386f53]
- Updated dependencies [c35206c]
- Updated dependencies [d2bac42]
- Updated dependencies [755b7d4]
- Updated dependencies [da30181]
- Updated dependencies [c35206c]
  - @ez-kit/data-grid-react@0.9.0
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

- c5dcdc5: The prebuilt `DataGrid` binds the all-in feature set, so it no longer asks for `features`

  `import { DataGrid } from '@ez-kit/data-grid-heroui'` already carries all fourteen component
  groups, and those components read the features' APIs — so they drag the implementations in
  whatever set a call site names. Measured against this kit, the prebuilt grid with a sorting-only
  set was 51.7 kB gzipped against 55.7 kB with every feature: 3.9 kB, for an eight-line import block
  at every call site. It now registers everything and `features` is optional there.

  Nothing is removed: passing `features` still **replaces** the bound set, which narrows what the
  grid does — state slices and APIs — without giving those bytes back. `features` also stays
  required on `@ez-kit/data-grid-react` and on any bundle you build with `createDataGrid` without
  one, which is the path where composing a set still decides what ships: four component groups plus
  a narrow set measures 41.1 kB against the prebuilt grid's 55.7 kB, and the docs now recommend that
  shape for anything beyond a prototype. The shadcn registry's `data-grid.tsx` binds the set the
  same way.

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
- Updated dependencies [c5dcdc5]
  - @ez-kit/data-grid-core@0.7.0
  - @ez-kit/data-grid-react@0.8.0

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

### Patch Changes

- Updated dependencies [fa3470d]
- Updated dependencies [f5f9ca8]
- Updated dependencies [4f772fe]
  - @ez-kit/data-grid-react@0.7.0

## 0.6.0

### Minor Changes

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

- Updated dependencies [f41b16d]
- Updated dependencies [f41b16d]
- Updated dependencies [f41b16d]
  - @ez-kit/data-grid-react@0.6.0

## 0.5.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [864da28]
- Updated dependencies [864da28]
- Updated dependencies [f12aac9]
  - @ez-kit/data-grid-react@0.5.0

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
- Updated dependencies [9a95f22]
  - @ez-kit/data-grid-react@0.4.0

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

- 71a834f: Declare `@heroui/react` and `@heroui/styles` as **peer** dependencies instead of bundling them.

  HeroUI v3 is built on React Aria, whose components talk to each other through React context, and
  this kit's `styles.css` `@import`s `@heroui/styles`. As direct dependencies, a consumer who already
  had HeroUI could end up with a second, differently versioned copy — a second set of contexts, and
  HeroUI's whole stylesheet emitted twice. `@ez-kit/form-heroui` already declared them as peers; this
  brings the data-grid kit in line.

  **Breaking (install only):** install HeroUI alongside the kit —
  `pnpm add @ez-kit/data-grid-heroui @heroui/react @heroui/styles`. pnpm and npm resolve peers
  automatically, so most consumers need no change.

- 71a834f: data-grid-heroui: the toolbar keeps its slot name, and `data-has-value` is spelled once

  **`data-slot="toolbar"` reaches the DOM.** The React layer passes the attribute to whatever
  `Toolbar` a kit supplies; this kit's destructured `children` / `start` / `end` and dropped the
  rest, so the toolbar region simply had no name in heroui — `[data-slot="toolbar"]` matched
  nothing, and `filtering: { panel: 'toolbar' }` could not be told apart from the default
  placement by anything but the eye. Same omission `Tr` had with `data-row-id`, same fix: spread
  the remaining props. `role="toolbar"` stays.

  **`data-has-value` on a filter-panel chip is present or absent, never `"false"`.** The chip
  wrote `hasValue ? 'true' : 'false'` where the shadcn one writes `hasValue || undefined`, so one
  flag had two spellings and every selector over it had to know which kit it was looking at. It
  now matches shadcn. A stylesheet or test keyed on `[data-has-value="false"]` must switch to
  `:not([data-has-value])`.

  Both were found by the new browser specs for filtering, which assert the layer's `data-*`
  contract against a real layout rather than against jsdom.

- 71a834f: Fix the kit-bound `createColumns` / `createColumnHelper` type-checking nothing through the
  published `.d.ts`. Imported from a built kit, `cell: { type: 'nope' }`, a `select` column with no
  `config`, and a typo inside a known config all compiled and ran — surfacing as a blank cell — and
  `cell.component`'s parameter came back as an implicit `any`, so the form the docs teach did not
  compile under `strict`. The same code checked correctly against the kits' sources, which is why
  several audits missed it.

  Each kit now **declares** its `KitCellTypes` (the ids it registers and the config each declares)
  instead of deriving it from `typeof cellTypes`: a declared type survives the declaration emitter as
  a name, while the runtime registry — nine entries of real component types — is re-printed
  structurally, and over that blob the column types degenerate to an error type. A bidirectional
  compile-time proof in each kit keeps the declaration matching the registry it describes. The kits'
  `extendDataGrid` is annotated for the same reason, so the merged registry keeps checking too.

  **Breaking (types only):** `KitCellTypes` is now the cell-type contract rather than the type of the
  runtime `cellTypes` object — it no longer carries the renderer slots. Read those from `cellTypes`
  or `CellTypeRegistry` instead. Columns that only compiled because of the defect now report the
  error they always should have.

  `@ez-kit/data-grid-core` gains `CellTypeContractOf`, the projection those proofs are written with.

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

- 71a834f: Replace `rowActions.variant` with `rowActions.placement`, and let a custom row action be an inline button.

  One word at two levels instead of two words for one question. `rowActions.placement: 'inline' | 'menu'` is what `variant` was — where the built-in edit / delete pair lives — and an entry of `rowActions.actions` now carries the same `placement` for itself. `placement` names the container a control sits in, which is what this option always meant and what `filtering.panel.placement` and `pagination.pageSizer.placement` already say.

  Custom entries were menu-only, so `variant: 'inline'` governed the built-ins and quietly did nothing for the actions an application contributed — the same `ActionItem` that is a button in the selection bar could never be one in a row. An entry that should sit beside Edit and Delete now asks for it with `placement: 'inline'`, which makes its `icon` required at the type level (an icon button with no icon is a blank square) and is never implicit: an entry defaults to the menu whatever the column's placement is.

  The grid stops auto-sizing the actions column once entries are promoted this way, and says so: `actions` is a function of the row, so how many buttons a row renders is unknown when the column is built. Set `rowActions.column.width`; in development the cell reports the width it needs. An inline `{ id, component }` entry declares its own `width`, defaulting to one button and warning.

  An entry's `icon` is now the consumer's own element only — the built-in `GridMenuIcon` names (`'edit'`, `'delete'`, `'pin-top'`, …) are no longer accepted there. That vocabulary is semantic and each kit maps a name to the glyph it draws for _that grid affordance_, so lending `'delete'` to an application's Archive handed it the icon the kit means by the grid's own Delete.

  Entries also take `className`, applied to whatever the kit draws for them — the menu entry, the bar button, or the inline button.

- 71a834f: Drop the word "selected" from the floating selection bar — the count now reads as a bare badge (a HeroUI `Chip` in the heroui kit) followed by the separator and the actions, with the full label moved to `aria-label` for screen readers.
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

- 71a834f: Render `ClearFiltersButton`'s own children as its label. Both kits hardcoded the `FilterX` icon and
  dropped the `children` the React layer passes them, so `<DataGrid.ClearFiltersButton>Reset</DataGrid.ClearFiltersButton>`
  rendered an icon-only square instead of "Reset". Children now replace the icon and the button stops
  being icon-only when they are present; without children nothing changes.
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

- 71a834f: Grouped headers (`columns[].columns`) render flat instead of crashing the grid.

  The kit fed every level of the header into React Aria's collection as sibling columns, so a
  two-group / four-leaf header registered six columns against four cells per row and the collection
  threw before a row was drawn: `Cell count must match column count. Found 4 cells and 6 columns.`

  There is no shape that fixes it here. React Aria **removed** nested column support before its GA
  ([#5537](https://github.com/adobe/react-spectrum/pull/5537)), and the request to bring it back
  ([#5263](https://github.com/adobe/react-spectrum/issues/5263)) has been open since 2023 with no API
  proposed — a `Column` nested inside a `Column` is not a collection node there, verified in a
  browser with and without this kit's own components in the way.

  So the group rows are dropped and the leaf row renders alone, with one warning in development
  naming the limitation. Every leaf column keeps its sorting, filtering, menu and resize handle; only
  the group row is missing. **The shadcn kit renders grouped headers correctly.**

- 71a834f: Raise the delete confirmation as an `alertdialog` rather than a plain dialog.

  `ConfirmDialog` serves one feature, `deleting`, and what it asks is always destructive and always
  irreversible — the WAI-ARIA alertdialog pattern, not the dialog one. It was built on HeroUI's
  `Modal` (`role="dialog"`), so a screen reader read the prompt only once focus landed inside it
  rather than announcing it, and a stray click on the backdrop dismissed the question as if it had
  been answered. It now uses HeroUI's `AlertDialog`, which carries `role="alertdialog"` and does not
  dismiss on an outside click. The shadcn kit has been on Radix's `AlertDialog` all along; this
  closes the gap between them.

  Escape still cancels. HeroUI defaults `isKeyboardDismissDisabled` to `true` for an alert dialog;
  that is turned back off here, because Escape is the _safe_ answer to a delete prompt and a
  confirmation a keyboard user cannot back out of makes refusing harder than confirming.

- 71a834f: Colour destructive menu entries red again in the heroui kit — Delete rendered fully black in both the row-actions and column menus. HeroUI's `variant='danger'` reaches only two things: `.menu-item--danger [data-slot="label"]`, which no bare text node satisfies, and the item indicator. So each `Dropdown.Item` now wraps its wording in HeroUI's `<Label>`, and tints its glyph with the same `--danger` token by hand — which is what HeroUI's own with-icons example does.
- 71a834f: Divide overflow-menu sections in the heroui kit. `Dropdown.Section` groups its entries but draws no rule — HeroUI's own examples place a `<Separator />` between sections by hand — so the row-actions menu ran the pin entries straight on from Delete, and the column menu ran Hide on from the sort entries. The shadcn kit has separated them all along.
- 71a834f: heroui: keep `data-row-id` on body rows

  The `Tr` adapter consumed the attribute — it read the value into React Aria's collection `id`
  and then dropped it — so `[data-row-id]`, documented as part of the react layer's row contract,
  selected nothing under heroui while working under shadcn. It is now passed through alongside
  the `id`; React Aria's own `data-key` is unaffected.

- 71a834f: Fix the heroui selection bar clearing the selection out from under the action that was just pressed. `ActionBarItem` dismisses the bar after a press, the way a menu closes behind a chosen entry, and for this bar "dismissed" means `onOpenChange(false)` → clear the selection — so a bulk delete awaiting its confirmation dialog found nothing left to delete and removed no rows. The bar's items now cancel that select event; the × remains the only control that clears the selection.
- 71a834f: Stop one wide column from stretching every other one. The table box was floored at `max-content`,
  and a grid's max-content size resolves every `minmax(…, 1fr)` track to the _largest_ track minimum —
  so a 360px Title column pushed six 110–180px columns to 360px each and ran the table off the
  viewport. `min-content` is the sum of the track minimums, which is the floor this actually needs
  for its horizontal scroll.
- 71a834f: Drop the "Loading more…" caption from the infinite-scroll loader row in both kits — the fetching
  state is now the kit's spinner alone, matching the wordless refetch overlay. shadcn uses its own
  `Spinner` component (`components/ui/spinner`) instead of a hand-spun `Loader2`; heroui already
  used `Spinner` and only loses the text beside it. The label the caption carried survives as the
  spinner's `aria-label`, so a screen reader still announces the load. The error state and the
  manual "Load more" button keep their text — neither can be a spinner.
- 71a834f: Give the loading skeleton the same `data-slot` as every other row.

  `LoadingRow` is drawn by the kit — the shared layer hands it only a `columnCount` — and neither
  kit stamped the contract onto it, so the kit's own default won (`data-slot="table-row"` /
  `"table-cell"` under shadcn) and the skeleton became the one row in the body that
  `[data-slot="tr"]` did not match. A stylesheet or a selector written against the documented
  attributes skipped the whole loading state.

  Both kits now emit `data-slot="tr"` / `data-slot="td"` and mark the row `data-loading-row="true"`.
  It still carries no `data-row-id`: like the creating draft row and the expanded panel, it is a row
  of the table and not a row of the data.

- 71a834f: Render the first/last page buttons under `pagination.variant: 'compact'`. The React layer has always
  supplied `onFirstPage` / `onLastPage`, but neither kit's `Pagination` destructured them, so the one
  variant that navigates without page links had no way to reach either end. `numbered` already lists
  the boundary pages and `simple` deliberately offers only prev/next, so both stay unchanged.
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

- 71a834f: Render every number field in the kit through one `NumberField` control. HeroUI shows the decrement/increment buttons only when `NumberField.Group` + `DecrementButton`/`IncrementButton` are composed in, so the cell editor — which rendered a bare `Input` — looked like a plain text field; it now has its steppers. The column filter and both ends of a between-filter use the same control without steppers (a filter value is typed, not stepped), so they gain `NumberField`'s parsing and formatting and share the editor's border and background instead of being raw `<input type='number'>`.
- 71a834f: Give the row-actions cell's icon buttons an accessible name.

  Edit, Delete and the inline editing row's Save / Cancel are icon-only in both kits and carried no
  label of any kind — a screen reader announced four indistinguishable "button"s at the end of every
  row, and the destructive one among them was unannounced as such.

  They now take `aria-label` from the grid's message dictionary: `rowActions.edit` / `rowActions.delete`
  — the same strings the menu placement already renders as visible text — and `form.save` /
  `form.cancel` for the pair. Nothing visual changes, and a custom inline action was already labelled
  from its own `item.label`.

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
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
- Updated dependencies [71a834f]
  - @ez-kit/data-grid-react@0.3.0

## 0.2.0

### Minor Changes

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

- 7c3ca6a: Fix the toolbar Sort button stretching, and de-duplicate the kit blocks.

  **Breaking (DOM contract):** the toolbar's `SortMenu` trigger now carries
  `data-slot="sort-menu-trigger"` instead of `data-slot="sort-trigger"`. It collided with the
  column header's sort trigger, so the shared structural stylesheet's unscoped
  `[data-slot='sort-trigger'] { flex: 1 }` rule stretched the toolbar button across the toolbar's
  right group. Restyle against the new name if you were targeting that button.

  Internals, no visual change: `EmptyState` / `NoResultsState` now share a `StatePlaceholder`,
  `ActionsCell` / `CreatingActionsCell` share a `SaveCancelButtons` pair, and the dropdown icons
  for both menus moved into a per-kit `blocks/icons.tsx`.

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

- 79a6f4c: **Breaking:** `defineColumns` is renamed to `createColumns`. The signature and behaviour are unchanged — only the name differs, and there is no compatibility re-export.

  ```diff
  -import { defineColumns } from '@ez-kit/data-grid-react'
  +import { createColumns } from '@ez-kit/data-grid-react'

  -const columns = defineColumns<User>([{ accessorKey: 'name', header: 'Name' }])
  +const columns = createColumns<User>([{ accessorKey: 'name', header: 'Name' }])
  ```

  `define*` is a Vue/Vite idiom (`defineConfig`, `defineComponent`); the React ecosystem — and the rest of this package's own surface (`createTable`, `createColumnHelper`) — uses `create*`. The helper now matches its neighbours.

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

### Patch Changes

- a1bfede: fix(data-grid): floating selection bar no longer affects layout

  The floating selection bar was itself the `sticky` element, which stays in flow. In the
  heroui kit it mounted only once a row was selected, so selecting grew the grid by the bar's
  height and shifted everything below it; in the shadcn kit it was mounted permanently, so it
  reserved that height under every grid even with nothing selected.

  Both kits now render the bar absolutely inside a zero-height sticky anchor
  (`data-slot="action-bar-anchor"` / `data-slot="selection-bar-anchor"`). The bar overlays the
  last rows instead of displacing them, and the grid's height is identical whether or not rows
  are selected. Sticky-to-scrollport behaviour, `align` and `sideOffset` are unchanged.

- ed0250e: Rewrite both kit README quick-starts against the real entry point. They previously imported `createColumns` from `@ez-kit/data-grid-react` — which drops cell-type checking against the kit's own registry — and called `createTable` at module scope, outside React, so the grid never reacted to a changing `data` prop and the whole `useDataGrid` option layer was bypassed. Both now import everything from the kit, call `useDataGrid` inside the component, type the row via `createColumns<User>`, and ask for one package rather than three.
- Updated dependencies [ed0250e]
- Updated dependencies [9707040]
- Updated dependencies [ed0250e]
- Updated dependencies [fe267fa]
- Updated dependencies [fe267fa]
- Updated dependencies [ed0250e]
- Updated dependencies [fe267fa]
- Updated dependencies [fe267fa]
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
- Updated dependencies [d709ff3]
- Updated dependencies [fe267fa]
- Updated dependencies [d709ff3]
- Updated dependencies [a132c57]
- Updated dependencies [fe267fa]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [1f19a95]
- Updated dependencies [86e6363]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [af8d6a1]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [1f068e5]
- Updated dependencies [1f068e5]
- Updated dependencies [9707040]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [d825988]
- Updated dependencies [abaa123]
- Updated dependencies [1f068e5]
- Updated dependencies [79a6f4c]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [a166bc0]
- Updated dependencies [1f068e5]
- Updated dependencies [ed0250e]
  - @ez-kit/data-grid-react@0.2.0

## 0.1.1

### Patch Changes

- c76b87b: fix(heroui): lay columns out on the model's widths so pinning lands where it should

  The kit left column widths to native table layout, so the rendered widths drifted from the
  table model (a long cell value stretched its column past its declared `size`). Every pin
  offset is computed from that model, so pinned columns stuck at the wrong place — leaving a
  gap between neighbouring pinned columns that the scrolling content showed through — and the
  pin shadow floated over the middle of the table instead of hugging the pinned edge.

  Rows now carry the same CSS grid column template shadcn uses, so the rendered widths are the
  model widths. Column `size` (and therefore column resizing) now takes effect in this kit.

  Also drops the sample label HeroUI's docs example ships on `Checkbox.Content`, which was
  printing "Enable email notifications" next to every selection checkbox.

- Updated dependencies [904d9df]
- Updated dependencies [6cf77ea]
  - @ez-kit/data-grid-react@0.1.1

## 0.1.0

### Minor Changes

- 24bf599: Re-export the full consumer surface from the kit packages, so a kit is self-sufficient and consumers no longer need `@ez-kit/data-grid-react` as a second dependency to reach it.

  Newly available from `@ez-kit/data-grid-shadcn` and `@ez-kit/data-grid-heroui`:
  - values — `defineColumns`, `extractState`, `parseState`, `useExtractedState`, `ValidationError`
  - types — `ColumnDef`, `ColumnFiltersState`, `DataGridProps`, `DateRangePreset`, `SortingState`, `TableState`

  ```ts
  // before — two packages
  import { DataGrid, useDataGrid } from '@ez-kit/data-grid-shadcn'
  import { defineColumns } from '@ez-kit/data-grid-react'

  // after — one
  import { DataGrid, useDataGrid, defineColumns } from '@ez-kit/data-grid-shadcn'
  ```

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

### Patch Changes

- Updated dependencies [005a133]
- Updated dependencies [f81d1af]
- Updated dependencies [1edda75]
- Updated dependencies [6c179f3]
- Updated dependencies [803b41b]
- Updated dependencies [146122e]
- Updated dependencies [1edda75]
  - @ez-kit/data-grid-react@0.1.0
