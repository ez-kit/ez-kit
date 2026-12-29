# AGENTS.md

Guidance for coding agents working in this repository. This file is the single source of truth:
`CLAUDE.md` imports it, and other agents read it directly. Edit it here, never in a copy.

## Decision records

This file states each rule; the reasoning behind it — measurements, history, rejected
alternatives — lives in an ADR under `openspec/decisions/`, linked from the rule. **Read the ADR
before changing, removing or re-proposing anything it covers.** A new long-lived decision gets a
new ADR, and its one-paragraph rule goes here with the link; keep the rationale out of this file,
which is loaded into every agent session. See `openspec/decisions/README.md` for the format.

## Architecture Constraints

### Docs design tokens

Authored UI under `apps/docs/{app,components,hooks,lib}` uses color, typography, spacing, radius and elevation tokens from `apps/docs/app/{palette,theme,geometry,typography}.css`, including in shadcn components. Use semantic utilities such as `bg-background`, `text-muted-foreground`, `p-4`, `rounded-lg` and `shadow-md`; scale utilities and token variables are allowed. Add a missing token to the matching shared token file; do not suppress the guard. Layout measurements, structural 1px offsets, motion and shared example snippets/packages are outside its scope. `apps/docs/scripts/check-design-tokens.mjs` runs in docs lint and lint-staged; `apps/docs/test/design-tokens.test.ts` tests it. Rationale: [ADR 0058](openspec/decisions/0058-docs-design-tokens.md).

### No styles in `packages/data-grid/react/react`

The shared React package (`data-grid/react/react`) must contain **zero visual styling** — no inline `style={{}}`, no Tailwind/className-based styles. All visual styling belongs exclusively in the UI kit packages (`shadcn`, `heroui`). The react package may add semantic `data-*` attributes to elements so that UI kit CSS can target them, and may pass through a class it was **given** — `column.headerClassName` / `cellClassName`, `rowProps().className`, `layout.classNames` — without authoring one. The test is authorship, not the attribute: a literal class name written in this package is the violation. The one exception is `ez-data-grid`, which the grid root always carries: it is the scope every rule in `@ez-kit/data-grid-react/styles.css` sits under, so the structural stylesheet reaches nothing outside a grid. It marks a boundary and styles nothing itself; do not add a second class beside it.

### No `React.memo` in the data grid

The three data-grid React packages and the data-grid docs examples use **no `memo` / `React.memo`**. Re-renders are isolated by selector subscriptions (`useDataGridState`, `useDataGridSelector`, `useGridContext`, each with `{ compare }`), by stable values (`useMemo` / `useCallback` on **values**) and by composition. ESLint enforces it (`no-restricted-syntax` + `no-restricted-properties`; the GridMessages block spreads `NO_MEMO_IMPORT_SYNTAX` into its own list — keep it there), and `data-grid/host-rerender-isolation.test.tsx` holds the guarantee. The only legitimate disable is a test proving the grid **accepts** a consumer's memo-wrapped renderer. Rationale: [ADR 0001](openspec/decisions/0001-no-react-memo.md).

### Composed grid children own their reactive dependencies

A grid component must observe the mutable model values it renders without relying on a parent
creating fresh JSX. State dependencies use selector subscriptions; replacing data, column
definitions or configuration is published separately by `TableProvider`, while the table's own identity stays
stable. `setData` refreshes the React owner so that publication also covers imperative updates.
Regression tests retain JSX elements across updates and check the DOM after each transition;
unrelated host renders must still leave cells, headers and rows alone.
Rationale: [ADR 0026](openspec/decisions/0026-composed-grid-reactivity.md).

### Grid composition, virtualization and scroll

- The grid iterates and keys mounted row, cell, header and footer items. Keep the table shell and leaf content hooks. Use `useDataGridRow().rowProps` and `RowCells` with a compatible custom row host. [ADR 0039](openspec/decisions/0039-grid-owned-item-composition.md)
- Both virtual axes share one declared scrollport and can be enabled independently. Bare `true` enables rows only. Keep full logical column geometry, pinned tracks and an adaptive fit layout. [ADR 0040](openspec/decisions/0040-grid-virtualization-axes.md)
- Fixed row estimates remain the default. Dynamic rows measure mounted roots and retain the largest observed height by ID until the content or layout changes. [ADR 0041](openspec/decisions/0041-grid-dynamic-row-measurement.md)
- The grid owns edit interactions and keeps session values through eviction. Give remounted editors controlled values and reserve focus for explicit editing actions. [ADR 0042](openspec/decisions/0042-grid-edit-session-ownership.md)
- React table scroll commands resolve IDs in the visible model, preserve focus and use the registered scrollport. Keyboard navigation uses logical coordinates. [ADR 0043](openspec/decisions/0043-grid-scroll-by-identity.md)

### Grid page resets

Page-based grids reset the page in the same state update that applies sorting, column filters
or global search. `pagination.autoResetPageIndex` defaults to true even for manual pagination.
The base grid preserves the page on controlled state restoration and data refresh. The Query
connector respects the opt-out and an explicitly changed controlled page while retaining its
pending reset for criteria-only changes. [ADR 0048](openspec/decisions/0048-grid-page-reset.md)

### Column filters belong to columns

Grid filter controls resolve against filterable columns, including hidden ones. Application query
parameters without a column belong to application state and may be combined with the grid's column
filters when fetching data. Rationale: [ADR 0034](openspec/decisions/0034-column-filters-belong-to-columns.md).

### Filter input commit timing

Built-in filter editors classified as text or single-number, and global search, debounce user edits
in the shared React input layer. With `draft: true`, they write into the table draft immediately;
`FilterModel.debounce` retains the configured delay. Model/table setters, panel batches, discrete
controls, and custom editors stay synchronous. Explicit clear/reset/replacement commands invalidate
pending input by target or axis even when the stored value is unchanged; coordination stays outside
table state and persistence. Numeric parsing belongs to the kit. Inputs do not apply the draft on Enter. Rationale:
[ADR 0026](openspec/decisions/0026-filter-input-commit-policy.md).

### Vendored shadcn primitives are immutable

`packages/data-grid/react/shadcn/src/components/ui/**` is this package's deliberate fork of shadcn's primitives — **do not hand-edit it**; new behaviour goes into `blocks/` adapters (see `packages/data-grid/react/shadcn/CLAUDE.md`). The rule is shadcn-only: heroui's `components/ui/action-bar.tsx` is hand-written and editable, and shadcn has no counterpart on purpose — do not re-add one. The payload files (`components/ui/**`, `blocks/**`, `hooks/**`, `lib/**`, `data-grid.tsx`, `dnd.tsx`, `styles.css`) are the shadcn registry: `data-grid.json` carries all but `dnd.tsx` and no `@dnd-kit`; `data-grid-dnd.json` carries `dnd.tsx`, both `@dnd-kit/react` and `@dnd-kit/dom` (not duplicates) and depends on the grid item. An edit here reaches every `shadcn add` consumer, and `shadcn add` has no uninstall — treat it as public API. Never document an index URL as installable. Guard: `apps/docs/test/registry-payload.test.ts`. Rationale: [ADR 0002](openspec/decisions/0002-shadcn-vendored-primitives-and-registry.md).

### One optional dnd-kit implementation

The binding lives at `@ez-kit/data-grid-react/dnd-kit`, never on an ordinary entry. Both kits keep explicit `/dnd` value/type re-exports and their customization seams. Both drag libraries remain aligned optional peers and external imports, including sortable subpaths. Shared code authors no styles. The separate drag registry item copies the wrapper and installs both peers; its grid dependency requires the React release supplying the subpath, published before the production registry deploys. Rationale: [ADR 0025](openspec/decisions/0025-shared-optional-dnd-kit-adapter.md).

### The data-grid's features are composed by the consumer

TanStack Table v9: `features` is **required** on `TableConfig` / `UseDataGridConfig`, with no default. `allDataGridFeatures` lives on `@ez-kit/data-grid-core/features/all` — never move it back onto `./features` (a spread anchors everything; `/* @__PURE__ */` does not help). The kits' prebuilt `DataGrid` binds it in each kit's `data-grid.tsx`, never in `index.ts`, and every `DataGridBundle<KitCellTypes, KitFeatures>` annotation carries the set. Exactly three features are structural (`columnVisibilityFeature`, `columnPinningFeature`, `columnSizingFeature`); keep the scoped `no-unnecessary-condition` disables on the optional-feature guards (`feature-optionality.test.tsx`). Registering a feature does not enable it (`sorting: false` beside `rowSortingFeature` is not a finding). Feature guards are **runtime-only** dev warnings — the compile-time gate was deliberately not delivered; do not restore that claim. Components are typed against the widest `GridFeatures`. There is no `_features` array; plans that mention it are history. Rationale: [ADR 0003](openspec/decisions/0003-consumer-composed-features.md).

### Settled data-grid API decisions — do not re-propose

The data-grid public API has been audited several times. The following were **considered and
deliberately kept**; re-proposing them is churn, so if a review turns one up, cite this section
and move on.

- **`resizing.mode: 'onChange' | 'onEnd'` keeps TanStack's vocabulary.** Unlike `size` /
  `minSize` / `maxSize` (folded into `width`) or `sortUndefined`'s `-1` / `1` (replaced by
  `'first'` / `'last'`), these two names are what every TanStack Table user already knows the
  option by and they read correctly on their own. That `mode: 'onChange'` sits beside the
  feature's own `onChange` callback is noted and accepted.
- **`pagination.pageSize` and `initialState.pagination.pageSize` are both allowed.** The option
  is where an author _states_ the size; the seed is where a deep link _restores_ the one the
  user picked. Writing both is a mistake, and `createTable` warns about it in development.
- **Logical vocabulary where the axis flips under RTL, physical where it does not.** `align`, `Toolbar.start` / `.end` and column `pinning` are `start` / `end`; row pinning stays `top` / `bottom`. Two axes, not an inconsistency — do not unify. English labels stay `'Pin Left'` / `'Pin Right'`. Rationale: [ADR 0004](openspec/decisions/0004-logical-vs-physical-pinning.md).
- **One filter-operator vocabulary; behaviour is read from `input`, never from the id.** Operators are bundle config (`createDataGrid({ operators })`; `defaultOperators` bound only in each kit's `data-grid.tsx`). No type-specific spelling of an existing comparison, no table-level registry. `inputOf` (`data-grid/operator-input.ts`) is the one lookup — an `=== 'between'` in a package is the regression. `filterFn` stays a method. Rationale: [ADR 0005](openspec/decisions/0005-filter-operator-vocabulary.md).
- **Ready-made operator labels live in `messages.operators`; a definition's own `label` always wins.** `defaultOperators` carries no `label`; the group (`labels: 'date' | 'boolean'`) is a literal on the definition, never looked up by the column's cell type. Each `@ez-kit/data-grid-core/messages/*` language subpath exports `messages`, a full `GridMessages` — a new key is translated into both shipped dictionaries in the same PR. Never a `locales` / `i18n` subpath, never `localizeOperators`. Rationale: [ADR 0023](openspec/decisions/0023-operator-labels-in-messages.md), [ADR 0024](openspec/decisions/0024-language-dictionary-exports.md).
- **Renderer slots are named for the feature they serve, at every level.** A cell type registers
  `view` / `editing` / `creating` / `filtering`; a column writes `cell.component` /
  `editing.component` / `creating.component` / `filtering.component`; the DI contract groups
  components under `editing` / `deleting` / `rowActions` / … — the option names, never a kebab or
  verb variant of them.
- **`ColumnMeta` fields carry the name of the column option they hold.** `pinning`, `align`,
  `cell`, `filtering`, `editing`, `creating`, `visibility`. A resolved value never gets a third
  spelling (it was `cellType` / `config` / `cellView` for the three halves of `cell`).
- **The config states behaviour; JSX states composition — there are no placement options.** The eight removed ones stay removed. An enum survives only if a kit stylesheet selects on its `data-*` value (`FilterChipsPosition`); check by enumerating attribute selectors in both kits, not by grepping values. When removing an option, sweep for the behaviour it described, not only its name. `DefaultLayout` mounts no page sizer. `filtering.variant` is gone: header filters vs. panel is `<DataGrid.HeaderCell>`'s render function — no runtime self-registration. Rationale: [ADR 0006](openspec/decisions/0006-composition-over-placement.md).
- **The system columns are configured like columns.** `selection.column`,
  `expanding.column`, `grouping.column`, `rowActions.column` and `ordering.row.column` take
  `SystemColumnDef` — `header`, `width`, `pinning`, `align`, `headerClassName`, `cellClassName`, in
  the column vocabulary and with the column scalar-or-object forms. What the column _does_ stays on
  the feature.
- **The row drag handle has a system column, `__drag__`.** It was once deliberately left to a
  consumer-written column, and that put the grip in an ordinary `minmax(size, 1fr)` track: it took a
  share of the free width like any data column, so a 48 px column rendered several times that and
  the centred grip floated far from the row's edge. A system column gets a fixed track. It is
  injected first, pinned at the start, only when `ordering.row` is on **and** the bundle has a drag
  adapter — core cannot see the adapter, so `useDataGrid` passes it down as
  `createTableOptions(config, { rowDrag })`. `ordering.row.column: false` hands placement back to the
  consumer. The cell renders the kit's `core.RowDragHandle`, an optional-tier slot whose fallback —
  the shared, glyph-less handle — is correct, which is what lets it sit outside `FullGridComponents`.
- **Only the persist utilities strip the columns the config places.** `table.grid.columnState { enforce, strip, signature }` is the one place the column rules live. `extractState` / `useExtractedState` drop forced columns (forced pinning — system columns and `pinning: 'start'` / `{ side }` — and `alwaysVisible`) from `columnPinning`, `columnOrder` and `columnVisibility`; `enforce` puts them back on every input, controlled `state` included, without reporting the correction. `onChange.*`, `onStateChange`, `useDataGridState` and `table.store.state` keep them — do not strip there. The criterion is forced, not system: an `initialSide` column is persisted. Forced columns sit on the outer edge of their side; forced end columns are never listed in `columnOrder`. Rationale: [ADR 0015](openspec/decisions/0015-persist-excludes-config-derived-column-state.md).
- **A bundle types its columns with its own registry.** `createDataGrid`'s `DataGrid` / `useDataGrid` (and the kits' prebuilt ones) take `columns: ColumnDef<TRow, TCellTypes & NoInfer<TExtra>>[]` (core's `ColumnDef`, node `unknown`) beside `cellTypes?: TExtra` — the bundle's registry, widened only by that grid's `cellTypes`. Keep the `NoInfer`: without it a column registers its own `cell.type`. Core's `TableConfig.columns` and the bare package grid stay unchecked; the public bundle types default the registry parameter to `UncheckedCellTypes`. Type-only — runtime unchanged. Rationale: [ADR 0016](openspec/decisions/0016-bundle-types-inline-columns.md).
- **Each column surface lays its own config over `cell.config` — there is no other per-surface props channel.** `filtering.config` / `editing.config` / `creating.config` merge over `cell.config` key by key, shallowly (create: cell < editing < creating, the list's inheritance), and each surface's renderers get the one merged `config` — `*.component`, cell-type renderers, the kit's `MultiSelectFilter` / `BetweenInput` and `FilterModel.config`; never `core.Input` or `OperatorSelect`, never a second prop like `filterConfig`. A layer holds no `items` / `useItems`, and the grid reads none of it. The type comes from `createDataGrid({ columnConfig: defineColumnConfig<…>() })`, a trailing parameter defaulting to unchecked; undeclared surfaces stay unchecked. No flag a kit reads (`allowsCustomValues`) goes into ez-kit. Rationale: [ADR 0018](openspec/decisions/0018-column-config-layers.md).
- **New UI is composed from `core` primitives; the component contract grows only by generic ones.** Any new key in `FullGridComponents` breaks external kits (a major after 1.0). Rejected generics: `Popover`, `Chip`, `Select`, `Dialog` — re-proposing one needs a second real consumer. New cell types go through the kit's cell-type registry, not the contract. Rationale: [ADR 0007](openspec/decisions/0007-core-primitives-contract.md).
- **A cell flash is an event, never table state.** No slice, no `onStateChange`, no persist; the phase is the cell's own React state, and the automatic flash compares values inside the rendered cell (in an effect, not in render). `table.flashCells` writes the last request into `cellFlashingFeature`'s **private** atom (made through `storeReactivityBindings()`, not exported — reached through `flashRequestsOf`); each data cell subscribes in an effect and checks the address in the callback. Do not move it into the store, add a listener map, or set `data-flash` from outside React. Rationale: [ADR 0019](openspec/decisions/0019-cell-flash-is-an-event.md).
- **The flash highlight is a `::after` overlay on the `td`, never its background.** The structural sheet positions it (`relative` only when not pinned); each kit paints it by `data-flash-status` with one token per status on the kit class (`--dg-flash-background` for `default`, `--dg-flash-{success,warning,error}-background`) and fades its opacity over `--dg-flash-fade-duration`. The status set is closed. It is shadcn registry payload — changing the mechanism is a public change. Rationale: [ADR 0020](openspec/decisions/0020-flash-overlay.md).
- **Optional shell slots, `core.Layout` and the presets.** `core.TableWrapper` / `TableScroll` / `Layout` are `FEATURE_OPTIONAL_COMPONENTS`: spread every prop, land `ref` on the element that actually scrolls — no DOM sniffing. The body is `children ?? core.Layout ?? <DataGrid.Table />`; kits bind `DefaultLayout` in `data-grid.tsx`, never `index.ts`. Presets place `ActionBar` by variant through `useActionBarSlots` (floating last, inline between toolbar and table) — restore neither earlier form. A preset mounts a control only when the grid has no other way into or out of that feature (`presets.test.tsx`). A layout is named for the API member that distinguishes it or the screen it belongs to — never a tier word. Rationale: [ADR 0008](openspec/decisions/0008-layouts-and-optional-slots.md).
- **Exactly one action bar, with a live section per concern — do not split it again.** `DataGrid.ActionBar` / `core.ActionBar` is required and in `GridFeature.Core`; selection and draft sections are live at once and bulk actions stay enabled beside a dirty draft. Guard: `apps/docs/e2e/packages/data-grid/selection/action-bar.spec.ts`. Rationale: [ADR 0009](openspec/decisions/0009-single-action-bar.md).
- **`layout.classNames` is a nested bag, and its keys join across option layers** — the only option that does. No flat `wrapperClassName` / `scrollClassName`. Rationale: [ADR 0010](openspec/decisions/0010-layout-classnames-bag.md).
- **Date presets belong to the column.** `betweenOperator` is number-only (`slider` / `min` / `max`, no `variant`); `filtering.presets` fills whichever operator is current; the preset menu is `core.Menu`, not a slot; column-level and a future table-level `presets` do not collide. Rationale: [ADR 0011](openspec/decisions/0011-date-filter-presets.md).

### Scoped overlay sessions

Each overlay provider owns a `createContextStore` store with subscription-free commands and per-entry selectors. An instance from `createOverlay()` delegates to one mounted provider. `open(Component, props?)` passes flat application props and a reserved `overlay` prop typed by `OverlayProps<Props, Result>`. Descendants read the same controls with `useCurrentOverlay<Props, Result>()`. Both controls and handles shallow-update the current session’s application props. Settle `result` at logical close and `closed` after committed removal. Keep UI kits out of the headless root and let the adapters bridge native presence and focus. Overlay context comes from the host under its provider. [Store ownership](openspec/decisions/0034-overlay-provider-store.md) · [Typed opening](openspec/decisions/0044-current-overlay-props.md) · [Completion](openspec/decisions/0036-overlay-completion.md) · [Kit presence](openspec/decisions/0037-overlay-kit-presence.md) · [Focus and context](openspec/decisions/0038-overlay-focus-context.md)

### The query gate keeps TanStack's names and has no data channel

`@ez-kit/query-react`'s `<Query>` hands render functions TanStack's `useQuery` result unchanged — `children(data, q)`, `error(error, q)`, no renamed or filtered fields. Descendants read the gate's data with TanStack's own `useSuspenseQuery` and the same `queryOptions`; that is a docs recipe (`query-react/data-under-gate.mdx`), not API. There is no `useData()`, no `createQueryScope` and no context carrying data — re-proposing one needs a concrete case the recipe cannot cover. Guard: `packages/query/react/src/data-under-gate.test.tsx`. Rationale: [ADR 0022](openspec/decisions/0022-query-gate-native-tanstack.md).

### InfiniteQuery preserves native pagination and shared fallbacks

`InfiniteQuery` accepts native infinite-query options through `query`, infers its types from those options, and passes the unchanged `useInfiniteQuery` result to `children(data, q)` and `error(error, q)`. It uses Query's data-first state resolution and QueryProvider fallbacks. Pagination, cache structure and fetching policy remain TanStack's responsibility. Rationale: [ADR 0027](openspec/decisions/0027-infinite-query-native-gate.md).

### Valtio selectors compare snapshot results

`@ez-kit/va-store` offers standalone `useSelector(proxy, selector, options?)` and the same hook bound to context and cached stores. Selectors read readonly snapshots and compare results with `Object.is`, overridable through `isEqual`. `Subscribe` accepts `selector` and `isEqual`, passing `(selected, rawProxy)` to children; without a selector it retains Valtio's automatic property tracking. `Store` and `useStore` remain subscription-free write surfaces. Rationale: [ADR 0025](openspec/decisions/0025-valtio-result-selectors.md).

### UI-independent query collections

Collection sources, API-convention factories and `useCollectionQuery` live in
`@ez-kit/query-react/collection`, with arbitrary externally owned params and native query/mutation
results. No second cache or parameter store, grid dependency or public execute method. New fetcher
mutation preparation runs inside mutationFn: callbacks receive original input, and retry repeats
preparation. Generated mutation keys use the base key plus operation; explicit/native keys retain
TanStack semantics. Grid state mapping, controlled criteria resets, page correction, form errors and prepared-variable
compatibility remain in qc-react. Rationale: [ADR 0031](openspec/decisions/0031-query-collections-and-ui-connectors.md).

### Query connectors, cache ownership and mutation sessions

Query integration lives in `@ez-kit/qc-react/data-grid`, with React and TanStack
Query peers and the shared grid peer required for this entry. The base grid stays
library-neutral and the connector imports no visual kit. `withQuery(bundle)`
preserves the bundle's types and compound surface, supporting either inline
`dataSource` or connected `useDataGrid` plus a supplied table. Native options are
the execution contract; fetcher factories and standalone read helpers normalize
to it. Operations supply capabilities; grid features still need explicit enablement. Rationale: [ADR 0031](openspec/decisions/0031-query-collections-and-ui-connectors.md), preserving [ADR 0028](openspec/decisions/0028-query-connector-boundary.md).

Connected grids read applied pagination/filter/sort state from table selectors and
use manual server processing. Factory keys are base/list/prepared-args or
base/infinite/collection-args; infinite cursors and transport signals do not enter
collection identity. Native sources preserve their keys and require explicit
invalidation scope. Successful automatic mutations invalidate both list families
without awaiting refetch, preserving native lifecycle semantics. Rationale: [ADR 0031](openspec/decisions/0031-query-collections-and-ui-connectors.md), preserving [ADR 0029](openspec/decisions/0029-query-grid-state-and-cache.md).

Pending form validation/submission disables Save and Cancel; permitted modal
dismissal abandons the form session without aborting an already-dispatched
connector mutation. Late results cannot update another session. Native lifecycle
callbacks see original errors, while transformError maps only the grid-facing
error. Bulk deletion requires one explicit executor, with no single-delete
fallback or inferred partial-success protocol. Rationale: [ADR 0030](openspec/decisions/0030-grid-mutation-sessions-and-bulk.md).

Inline connected grids expose the unchanged collection result to descendants through
`useGridQuery()`. The connector provides it through React context and the existing
`useDataGrid` hook returns the table. Rationale: [ADR 0033](openspec/decisions/0033-connected-grid-query-context.md).

Bulk deletion passes all selected IDs to one handler and captures the target IDs when confirmation
opens. `selection.keepRows` retains original records for selected IDs in `state.rowSelectionData`.
The bulk handler receives available originals as `originalRows` when retention is enabled.
Rationale: [ADR 0032](openspec/decisions/0032-bulk-delete-targets-selected-ids.md).

### Form element rendering and submission

`Form` accepts `renderForm?: boolean`, defaulting to true. With false, it provides the form instance and skips `FormElement`. Controlled children may receive the exact instance through a render function. `form.Submit` exposes the placement's `submitMode`. Kit buttons submit programmatically in this mode and preserve HTML ownership behavior in native mode. A standalone `FormProvider` uses native mode. Rationale: [ADR 0045](openspec/decisions/0045-form-element-rendering.md).

## Branching & Release Flow

- `develop` is the default integration branch — all feature branches fork from and merge into `develop`.
- **Merging the "version packages" PR into `develop` is the release; `main` is fast-forwarded, never merged into.** On every push to `develop`, `release.yml` either opens/updates that PR (changesets pending) or runs `pnpm release` and then pushes the same commit to `main` (none pending) — no `--force`, so only a fast-forward can land. `main` takes no PRs, is always an ancestor of `develop`, and is the Vercel **production** branch, so production docs never describe an unpublished API. `develop` and feature branches get Vercel **preview** URLs. Do not reintroduce a `develop → main` PR, a release branch into `main`, or a back-merge. Rationale: [ADR 0017](openspec/decisions/0017-release-from-develop.md).
- CI (`.github/workflows/ci.yml`) gates every PR into `develop` (and `integration/**`) with `build → lint → typecheck → test → size`
  (job name `verify`). A PR into `develop` is additionally gated on the browser suite, through the
  `e2e gate` job. That indirection is not decoration: the `e2e` matrix jobs cannot be required
  checks themselves, because when the matrix is skipped by its `if:` GitHub reports one check
  named `e2e (${{ matrix.project }})` — unexpanded, the matrix never having expanded — so
  `e2e (shadcn)` and its siblings would sit pending forever on precisely the version PR, which
  skips the suite. `e2e gate` has a fixed name, runs `if: always()`, and passes on `success` or
  `skipped` and on nothing else. Before this, `e2e` ran on every PR, cost ~6 minutes per kit and changed nothing — #233
  merged with both kits red, and the failure then hid on `develop`, where the suite does not run,
  until the next PR happened to surface it (#237).
- The promote push to `main` passes its branch protection only because `CHANGESETS_TOKEN` belongs
  to a repo admin and `enforce_admins` is off. If the PAT is reissued for a non-admin, publishing
  still works but `main` stops moving — give that actor a bypass rather than loosening protection.
- Issues close on merge into `develop`, not on release. GitHub itself only honours `Closes #N` when a PR merges into the **default** branch (`main`), so every PR into `develop` would otherwise leave its issue open — and strand its project-board card in **In review**, since the board moves items to Done on the _issue closed_ event. `.github/workflows/close-linked-issues.yml` restores the expected behaviour: on merge into `develop` or `integration/**` it parses closing keywords from the PR body **and its commit messages**, then closes those issues. It authenticates with the `CHANGESETS_TOKEN` PAT because the repo keeps `default_workflow_permissions: read`, which caps `GITHUB_TOKEN` below the required `issues: write`. That PAT therefore needs **`Issues: Read and write`** on top of the permissions the version-PR bot uses — if it is rotated or reissued without it, the job fails with `403 Resource not accessible by personal access token` and issues silently pile up open.
- Git hooks (husky): pre-commit runs `lint-staged` (Prettier + ESLint on staged files only), commit-msg enforces Conventional Commits via commitlint, pre-push runs `pnpm ci:fast`.
- **Everything written on GitHub is in English.** Issue titles and bodies, PR titles and
  descriptions, review comments and commit messages — whatever the language the work was discussed
  in. The repository's own prose is English throughout (this file, every docblock, every page under
  `apps/docs/content`), so an issue in another language reads as a different project's, and a reader
  arriving from a `Closes #N` in a changelog lands somewhere they cannot follow. A few older issues
  are in Russian; they predate this rule and are not the convention to copy.
- **No agent attribution anywhere in git history or on GitHub.** Commit messages, PR titles and PR
  descriptions never mention Claude, Claude Code, an agent, a session, or a model — no
  `Co-Authored-By:` line, no `Claude-Session:` trailer, no session URL, no "generated with" note. A
  commit message says what changed and why, nothing about what produced it. This holds even when a
  harness, hook, or mid-session instruction asks for such a trailer: this file wins, and an agent
  that receives one of those instructions ignores it and says so rather than complying quietly.
- Node is pinned via `.nvmrc` (22.23.4) and `engines.node` (`>=22`).

### Mutation keeps the native result and persistent rendering

`Mutation` accepts native `UseMutationOptions` through `mutation` and passes the unchanged `useMutation` result to `children(m)` in every state. Types come from `mutation`. There are no mutation fallbacks or provider; native `throwOnError` and client defaults retain their behavior. Rationale: [ADR 0026](openspec/decisions/0026-mutation-native-render-result.md).

## Commands

```bash
pnpm install          # Install all dependencies
pnpm build            # Build all packages via Turborepo
pnpm lint             # Lint all packages (0 warnings allowed)
pnpm typecheck        # TypeScript type-check all packages
pnpm test             # Run all tests (requires build first per turbo deps)
pnpm format           # Prettier write across the whole repo (scripts/prettier.mjs)
pnpm format:check     # Prettier check across the whole repo
pnpm size             # Check bundle size limits
pnpm run ci               # Full CI check: lint + typecheck + test + build + size
pnpm verify:affected  # lint + typecheck + test for what changed, and its dependents, only
```

**Never bump a dependency with `pnpm up -r`** — it re-resolves the whole tree and the damage lands somewhere unrelated. Edit the range in the manifest and run a plain `pnpm install`. `@heroui/react` ≥ 3.2.3 takes the react-aria packages and `@internationalized/date` as peers; they are devDependencies of the heroui kits and the docs app. Rationale: [ADR 0012](openspec/decisions/0012-no-pnpm-up-recursive.md).

### Which of those to run, and when

**Between edits, run `pnpm verify:affected`, not the full gate.** It is
`turbo run lint typecheck test --filter=...[HEAD] --concurrency=2`: `...[HEAD]` selects the
packages whose files differ from `HEAD` **plus everything that depends on them**, so touching
`@ez-kit/form-react` runs it, the two kits, and `@ez-kit/docs`. `docs` belongs in that set and is
not incidental — `docs-option-names.test.ts` is what catches a documented option name that no
longer matches the real type, and it is the check a package-only run misses. Turbo replays
everything unchanged from cache, so the usual cost is seconds.

**Run the full gate once, before committing, and run it sequentially** — `build`, then `lint`,
then `typecheck`, then `test`, then `size`, each its own `turbo run`. Doing all five in one
invocation lets `@ez-kit/docs#typecheck` race `@ez-kit/docs#build` over `.next/types` and fail
with `TS6053 … cache-life.d.ts not found`, which is an artefact of the parallelism and not a
defect. `pnpm run ci` already sequences them.

**A red suite on a busy machine is usually not a red suite.** Every vitest instance sizes its
worker pool to the machine, and turbo runs several packages at once, so an unconstrained run can
put an order of magnitude more threads on the box than it has cores. Nothing fails outright —
tests that wait on a deadline (`waitFor`, and vitest's 5 s default) stop being scheduled in time,
and one test in whichever package lost the race goes red. The symptoms are distinctive: **only
timeouts, never a failed assertion, and the same test passes when its package is run alone.**
`vitest.shared.ts` caps `maxThreads` **and** raises `testTimeout` to 15 s, and the root `test`
script caps turbo's concurrency — the caps alone reduced this without removing it (a measured
failure sat at 5466 ms against the old 5000 ms limit), so the three are one fix rather than
alternatives. When it still matters, run the one package directly. If you raise the timeout again,
put the measurement that justified it in the same change.

Run a single package's tests directly (faster, no turbo overhead):

```bash
pnpm --filter @ez-kit/zu-store test
pnpm --filter @ez-kit/data-grid-core test
```

Watch mode for a specific package:

```bash
cd packages/zu-store && pnpm exec vitest
```

Docs app:

```bash
pnpm docs:dev         # Start the Fumadocs dev server
pnpm docs:build
pnpm docs:start       # Serve the production build
```

`dev` and `build` both run `build:deps` (`turbo run build --filter=@ez-kit/docs^...`) first, so the docs app always compiles against freshly built packages — no separate build step needed.

The docs app's `.source` directory (fumadocs-mdx codegen) is generated, gitignored, and regenerated by `next build`; `pnpm exec fumadocs-mdx` rebuilds it on demand. A stale or empty `.source` shows up as `Cannot find module 'collections/server'` or `'.source/server.ts' is not a module` — regenerate rather than chase it.

Generate a new package:

```bash
pnpm pkg:new          # Runs turbo gen package — interactive prompts
```

Release flow (automated — changesets, `.github/workflows/release.yml`):

1. In a feature PR into `develop`, run `pnpm changeset` and commit the generated
   `.changeset/*.md` (pick the packages + bump type + summary).
2. Once changesets land on `develop`, the `release` job opens/updates a
   **"version packages"** PR into `develop` (bumps versions, writes CHANGELOG,
   consumes the changeset files).
3. Merging it is the release: the next `release` run finds no pending changesets,
   runs `pnpm release` (`turbo run build && changeset publish`) → npm **with
   provenance**, git tags, GitHub Releases — and then fast-forwards `main`, which
   deploys the production docs.

`changesets` `baseBranch` is `develop`. Publishing uses **npm trusted publishing
(OIDC)** — no long-lived npm token. Each `@ez-kit/*` package must have a trusted
publisher configured on npmjs.com (repo `ez-kit/ez-kit`, workflow `release.yml`,
no environment — it trusts the workflow file, not a branch); the job upgrades npm
to ≥ 11.5.1 and relies on `id-token: write`.
A brand-new package's first version must be bootstrapped once from a local
`pnpm release` (the trusted publisher can only be set after the package exists).
The version-PR bot uses the `CHANGESETS_TOKEN` PAT because the org blocks
the default token from creating PRs. Local manual release stays possible with
`pnpm changeset` / `pnpm version-packages` / `pnpm release`.

**`@ez-kit/data-grid-shadcn` never goes in a changeset.** The kit ships as a shadcn registry item,
not an npm package, so it is `private` and listed in `.changeset/config.json`'s `ignore` — and
changesets refuses a changeset that names an ignored package beside a released one, failing the
`release` job _after_ the merge, where it quietly stops the version PR from being written. A
changeset naming only ignored packages is the mirror image: `version` neither consumes nor reports
it, so it sits in `.changeset/` forever. `scripts/check-changesets.mjs` (first steps of `pnpm lint`,
beside `check-site-url.mjs`) fails on both, so the PR that writes one finds out. A change to the
shadcn kit that is worth a release note belongs on the package it is visible through — usually
`@ez-kit/data-grid-react`, or `@ez-kit/docs`, which serves the registry JSON.

The version PR (`changeset-release/develop → develop`) re-runs `verify` but **not** `e2e` (the
job's `if:` in `ci.yml` excludes it; `e2e gate` still reports, and passes, because a skipped suite
is a pass). It touches only `version` fields, CHANGELOGs and the changeset files it consumes —
every internal dependency is declared `workspace:^` / `workspace:*`, so changesets rewrites no
range and the lockfile does not move, and a second three-job browser suite would re-measure the
same commit.

`verify` stays on it: it is the last gate in front of `changeset publish`, and the one run where
`pnpm lint` sees the CHANGELOGs that were just written from changeset summaries, so a stale
`ez-kit*` origin in a changeset body is caught by `check-site-url.mjs` before it ships.

## Architecture

This is a **pnpm + Turborepo monorepo** of ESM-only React utility libraries.

### Workspace layout

```
apps/
  docs/                         # Fumadocs-based Next.js documentation site
    app/
      (site)/
        docs/[[...slug]]/       # The documentation pages themselves (MDX, via fumadocs `source`)
      (embed)/
        examples/shadcn/[slug]/ # Bare example routes — one per UI kit, iframed by <ExampleFrame />
        examples/heroui/[slug]/ # Both render the SAME example component (see registry.ts)
    shared/
      DataGrid.tsx              # Runtime switcher — lazy-loads shadcn or heroui DataGrid based on context
      data-grid/
        examples/               # data-grid examples — one set of components used by BOTH shadcn and heroui
          manifest.json         # id → sourceFile + exportName (register new examples here)
          registry.ts           # sourceFile → dynamic import — hand-maintained, also update it
          components/           # example components, rendered via DataGridTypeProvider context
      examples/                 # Newer per-package live examples — examples/<package>/<name>.tsx (zu-store, va-store)
    scripts/
      dev-server.mjs            # `pnpm docs:dev` entrypoint
      verify-manifest-coverage.mjs  # Asserts every manifest example is referenced from some .mdx (run manually)
packages/
  zu-store/           # @ez-kit/zu-store — Zustand context store factory (+ history middleware, store-cache, persist front)
  va-store/           # @ez-kit/va-store — Valtio context store (+ history, store-cache, persist front)
  store-core/         # @ez-kit/store-core — shared foundation under both: store ids, service registry, plugin contract, instance cache, store port + path helpers
  store-persist/      # @ez-kit/store-persist — the manager-agnostic persist engine (URL/storage/IndexedDB), consumed through a binding package
  data-grid/
    core/             # @ez-kit/data-grid-core — headless data-grid (TanStack Table)
    react/
      react/          # @ez-kit/data-grid-react — framework-agnostic React adapter
      shadcn/         # @ez-kit/data-grid-shadcn — Shadcn UI flavour
      heroui/         # @ez-kit/data-grid-heroui — HeroUI flavour
turbo/
  generators/         # Plop-based package scaffolding (config.ts + templates/)
```

### Snapshot persistence behind two store ports

Applications import `persist` from their binding and declare storage in the store initializer.
The shared package reaches Zustand and Valtio through `StorePort`. Multiple storages select
disjoint fields. A keyed snapshot uses the store's structural cache address when present.
Custom storages implement the public `PersistBinding` interface.

React Router publishes a shared service. Store observers activate query bindings independently
of cached store lifetime. Navigation preserves application location state and distinguishes own
commits from external navigation using generated location keys.
Rationale: [ADR 0032](openspec/decisions/0032-router-state-and-navigation-identity.md)
and [ADR 0033](openspec/decisions/0033-snapshot-persistence.md).

A store Provider's optional `persist.url` defaults to true. Only committed Providers with URL
sync enabled own a query connection. When the last enabled observer leaves, discard
URL edits still queued for dispatch.
Reconnecting uses the configured restore behavior. Store lifetime, cache ownership and other
persistence sources remain independent of URL participation.
Rationale: [ADR 0046](openspec/decisions/0046-provider-url-observers.md).

New managed stores read a synchronous React Router snapshot before rendering children.
Retained instances reconcile in commit before new readers mount. Subscriptions and writes
remain commit-only. [ADR 0049](openspec/decisions/0049-provider-url-first-render.md)

On reactivation or navigation, publish the destination route and children after the shared store
has reconciled the URL. Keep the mounted subtree and store identity. Same-address cache readers
inside the Provider may read its private candidate before registration.
[ADR 0050](openspec/decisions/0050-url-reader-ordering.md)

ReactRouterPersistProvider coordinates one navigation per router subtree. Outer stores pass
selection changes to nested owners before reconciliation. Innermost readers receive location,
route matches and loader data together after reconciliation.
[ADR 0051](openspec/decisions/0051-router-navigation-coordination.md)

Coordinate reader publication per direct child branch, including children in fragments. URL
edits still queued when an owner disconnects are discarded. Once navigation is dispatched,
the provider does not roll it back or manipulate its loader or application blockers; it can
still commit after the owner leaves. [ADR 0057](openspec/decisions/0057-router-disconnect-semantics.md)

Pending URL edits merge, with `push` preserved if any edit requests it. Keep edits pending
while an application blocker holds the navigation. A reset or redirect that does not confirm
the requested URL leaves the store dirty unless the application restores it externally.
[ADR 0057](openspec/decisions/0057-router-disconnect-semantics.md)

Search parameter storage infers one codec per selected initial field. Plain objects, empty
arrays and arrays of objects use JSON. Scalar fields and non-empty homogeneous arrays of
supported scalar values use their typed codecs. Invalid JSON or a mismatched root restores
the field default. Application schemas can validate the contents through `validate`.
Rationale: [ADR 0047](openspec/decisions/0047-json-query-fields.md).

Only committed cache observers own retained instances. A removal requested while mounted takes
effect after the last observer leaves. Container disposal releases every entry.
Rationale: [ADR 0030](openspec/decisions/0030-cached-render-candidate-ownership.md)
and [ADR 0031](openspec/decisions/0031-active-cache-eviction.md).

The snapshot persistence release is an explicitly authorized breaking minor. Keep package
versions independent and use the normal major version rule for other breaking releases.
Rationale: [ADR 0029](openspec/decisions/0029-scoped-persistence-minor-exception.md).

### Package conventions

- **Store packages are named `<first two letters of the backing library>-store`** — `zu-store`
  (Zustand), `va-store` (Valtio). A future Redux binding is `re-store`, MobX is `mo-store`. The
  directory name, the npm name (`@ez-kit/<name>`), and the docs route (`/docs/<name>`) all match.
- **Every other adapter is named `<feature>-<framework>`** — `data-grid-react`, `form-react`,
  `query-react` (`packages/query/react`, over TanStack Query). No library prefix (`ta-query`) and
  no `react-query`, which collides with `@tanstack/react-query`. A `<feature>-core` package appears
  only once two adapters share code. Rationale: [ADR 0021](openspec/decisions/0021-query-package-name.md).
- Public API exported exclusively from `src/index.ts`
- Built with `tsup` → ESM output + `.d.ts` declarations into `dist/`
- Each package extends `tsconfig.base.json` and uses `@/*` → `src/*` path alias
- Tests live in `src/**/*.test.ts(x)` or `test/**/*.test.ts(x)`, run with Vitest in jsdom
- Each package has a `size-limit` budget enforced in CI, tuned to roughly its real size plus ~15%
  headroom so a regression actually fails the check. **Every entry `ignore`s the package's own
  runtime `dependencies`**, so the number is the package's own code: a budget that counted
  dependencies answered "how heavy is our dependency tree" and could be blown by someone else's
  release — `@tanstack/table-core` shipping a minor would have failed CI in an unrelated PR. Peer
  dependencies (`react`, `@heroui/*`, `zustand`, …) are excluded by `size-limit` itself, so they
  never counted. A workspace package that depends on another (`data-grid-react` → `data-grid-core`)
  ignores it too — that one has its own budget, and counting it twice hides where growth happened.
  When adding a dependency, add it to the entry's `ignore` list

  **The ~15% rule buys a working check at the price of a wide one on the big entries, and
  `@ez-kit/data-grid-react`'s `dist/index.js` is the one to watch.** The percentage is flat while the
  entries are not: 15% of that entry is ~4.6 kB of slack, against the 38 B and 61 B margins that have
  triggered retunes elsewhere. So a regression has to be substantial to fail there, where on a 260 B
  subentry it has to be trivial. The trade is deliberate rather than stumbled into — the alternative
  is a hand-picked tighter number per entry, which goes red on the next innocuous edit and trains
  everyone to raise it without looking, which is the failure mode this convention exists to avoid.
  Note the budgets live in each package's `package.json`, which is JSON and cannot carry a comment
  beside a `limit`, so a note about one belongs here.

- Packages declare `"sideEffects": false`

### The public origin lives in one place

The site resolves its own origin at build time from Vercel's `VERCEL_PROJECT_PRODUCTION_URL`
(`apps/docs/lib/shared.ts`), which is "the shortest production custom domain, or vercel.app domain
if no custom domain is available" — so attaching a domain in the dashboard is the entire migration
for `llms.txt`, OG images and canonical links; no origin is hardcoded there.

What a deployment cannot rewrite is published text: npm READMEs, and the `npx shadcn add <url>`
command a reader copies out of a docs code fence. Those name the origin from `site.config.json` at
the repo root, and `scripts/check-site-url.mjs` (first step of `pnpm lint`) fails if any `.md`/`.mdx`
names a different `ez-kit*` origin. Change the domain there, run `pnpm lint`, fix what it lists.
This exists because an aspirational domain sat in a dozen files, install command included, while
resolving nowhere. Note the check has no exception list, so don't write a stale origin in prose
either — describe it, as this paragraph does.

### Where a package's API is documented

Each package's public API lives in its own `README.md` and on https://ez-kit-docs.vercel.app — deliberately not
duplicated here. A copy of an API in this file goes stale faster than anyone updates it, and a stale
copy is worse than no copy: it reads as authoritative while naming exports that no longer exist.

### Docs app architecture

**Runtime UI switching** — `apps/docs/shared/DataGrid.tsx` lazy-loads either `@ez-kit/data-grid-shadcn` or `@ez-kit/data-grid-heroui` based on `DataGridTypeProvider` context. The provider is set by `components/example-renderer.tsx` from the `kit` its `(embed)/examples/<kit>/[slug]` route passes in, so the two kits' routes differ only by that prop. Example components are written **once** and automatically work for both UI kits — there is no duplication.

**Two example conventions** — (1) **data-grid** examples are manifest-based: add the component to `apps/docs/shared/data-grid/examples/components/`, register it in `apps/docs/shared/data-grid/examples/manifest.json` (`id` → `sourceFile` + `exportName`), and — for a **new source file** — add a `sourceFile` → dynamic import entry to `apps/docs/shared/data-grid/examples/registry.ts`. That registry is hand-maintained on purpose: Turbopack cannot statically analyse an import built from a variable path when the targets are `'use client'` components pulled in from a Server Component. It is keyed by `sourceFile`, not `id`, because several ids can share one file. Miss it and the example throws `has no registry entry for "<sourceFile>"` when the page renders — lint, typecheck and build all still pass, so nothing catches it for you. Once registered, the example appears for both shadcn and heroui automatically. (2) **Other packages** (zu-store, va-store) use a flat per-package convention with no registry: drop a file at `apps/docs/shared/examples/<package>/<name>.tsx` and reference it from MDX by its relative path without the `.tsx` extension.

**One file may hold several examples** — the manifest maps each `id` to a `sourceFile` **and** an `exportName`, so several ids can share one file (e.g. `filter-chips.tsx` exports the auto/always/custom variants). Examples are declared as `export function <Name>Example()`; that convention is load-bearing for both the registry lookup and the source panel.

**Documented option names and e2e locators are checked against the source.** `apps/docs/test/docs-option-names.test.ts` resolves every option name in the data-grid, form, zu-store and va-store docs tables through `ts.TypeChecker` (deliberately not a grep), and coverage is total: a new page needs a `DocPage` and a `PAGE_ENTRIES` entry in `apps/docs/test/docs-options/page-type-map.ts`, with every table classified. Packages must be built first. `apps/docs/test/e2e-slots.test.ts` fails on a spec `data-slot` that no package authors. Rationale: [ADR 0013](openspec/decisions/0013-docs-guard-tests.md).

**What a partial import drags in is pinned per export** by `apps/docs/test/tree-shaking.test.ts` (esbuild over the built `dist`, the complete entry-point set per case). `data-grid-react`'s compound is one `/* @__PURE__ */ Object.assign(DataGridRoot, { … })` with a **flat** literal — never a spread, never back to assignments. Every member is also a named `DataGrid*` export, and `DataGridRoot` is compound-free. Rejected: moving the compound to a subpath, a getter namespace, `createDataGrid` rendering the bare root. Every guarantee here is an esbuild guarantee. The heroui footer is a React Aria collection section (`RacTableFooter`), not a portal. Rationale: [ADR 0014](openspec/decisions/0014-tree-shaking-guarantees.md).
**Live preview vs. source panel** — these come from two different places, which is why an example can render correctly while its source reads wrong (or vice versa). The live preview is an **iframe** of the real `(embed)/examples/<kit>/<slug>` route, so it always executes the actual component. The source panel is **text**: it is read from the file on disk and never executed. Examples render client-only via `next/dynamic` with `ssr: false`, so both kits share one path rather than letting shadcn SSR and heroui silently fall back. The reason originally given for that — a dynamic `require` in the heroui bundle that RSC could not run on the server — is **no longer true** and was corrected on 2026-09-11: `@heroui/react@3.0.3` contains no `require(` at all, and a page rendering the heroui grid through the normal server path prerenders at build time (`next build` marks it `○`, and the emitted HTML carries the full `<table>` and every row). Note `'use client'` was never the mechanism either way: a client component is still prerendered on the server, so the directive cannot skip an SSR a component could not survive. What remains is a choice about the docs — one code path for both kits — not a limitation of the heroui kit, and dropping `ssr: false` is now a live option rather than a blocked one.

### TypeScript

Root `tsconfig.base.json` uses `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, and `verbatimModuleSyntax`. All packages inherit from it.

### Linting

ESLint flat config (`eslint.config.mjs`) with `typescript-eslint` strict + stylistic rules. `import/order` is enforced (alphabetical, grouped by type). Type imports must use `import type`. `--max-warnings=0` is enforced in every package's lint script.
