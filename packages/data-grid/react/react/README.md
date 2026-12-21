# @ez-kit/data-grid-react

Framework-agnostic **React** adapter for [`@ez-kit/data-grid-core`](../../core). It provides the `useDataGrid` hook, the `DataGrid` render layer, state-persistence helpers, virtualization and infinite scroll — with **zero visual styling**. All colours, spacing and typography live in the UI-flavour packages; this package only emits semantic `data-*` attributes for those stylesheets to target.

You usually don't install this directly. Pick a flavour, which depends on this package for you:

- [`@ez-kit/data-grid-shadcn`](../shadcn) — Shadcn UI
- [`@ez-kit/data-grid-heroui`](../heroui) — HeroUI

Install it directly only when building your own UI flavour with `createDataGrid`.

## Install

```bash
pnpm add @ez-kit/data-grid-react react
```

TypeScript consumers need **TypeScript 5.4 or later**: the types a `createDataGrid` bundle hands
back use `NoInfer`, so that a grid's own `cellTypes` — not its columns — decide which `cell.type`
ids its columns may name.

## Building a flavour

```tsx
import { createDataGrid } from '@ez-kit/data-grid-react'
import '@ez-kit/data-grid-react/styles.css'

const { DataGrid, useDataGrid } = createDataGrid({
	components: {
		// ...your UI-kit components implementing GridComponents
	},
})
```

`createDataGrid({ components })` injects your UI components into the shared headless render layer and returns `DataGrid`, `useDataGrid`, and the re-exported column helpers.

## Composing a table

Static children are supported and stay reactive; a render function is optional:

```tsx
<DataGrid.Table>
	<DataGrid.Header />
	<DataGrid.Body />
	<DataGrid.Footer />
</DataGrid.Table>
```

Collection render functions receive one mounted item at a time. The grid applies visibility,
pinning, order, and both virtualization windows before calling them.

```tsx
<DataGrid.Body<Order>>
	{({ row }) => (
		<DataGrid.Row row={row}>
			{({ cell }) => (
				<DataGrid.Cell cell={cell}>{({ content }) => <CellDecoration>{content}</CellDecoration>}</DataGrid.Cell>
			)}
		</DataGrid.Row>
	)}
</DataGrid.Body>
```

Replace manual maps with these item callbacks. Header and Footer receive `headerGroup` and
`footerGroup`. Their row components receive `header`. The table shell receives `{ table }`.
`Cell` reads its row from `cell.row`. Use `useDataGridRow().rowProps` on a compatible custom
row root and `DataGrid.RowCells` inside it. The fallback, creation, expansion and loading
surfaces are owned by the grid.

Visibility, pinning, order, filtering, grouping and pagination update the components that read
them. Replacing data, columns or configuration, including through `table.setData` for data,
refreshes composed children. Keep inputs stable until they change and select additional state
with `useDataGridState`.

[Composition and migration guide](https://ez-kit-docs.vercel.app/docs/data-grid/layout/composition#migrate-collection-callbacks)

## Virtualization

Enable either axis with `virtualization={{ row: true, column: true }}`. Bare `true` enables
rows only. Use `row: { dynamic: true }` to measure mounted rows. Both virtual and ordinary
React tables expose `table.scroll.toRow(id)`, `toColumn(id)` and `toCell(rowId, columnId)`.
These commands use IDs from the current visible model and preserve focus.

[Virtualization guide](https://ez-kit-docs.vercel.app/docs/data-grid/virtualization)

## Core API subpaths

The adapter re-exports Core's root API and these separate entries, so a React consumer needs
only `@ez-kit/data-grid-react` as a direct data-grid dependency:

```tsx
import { allDataGridFeatures } from '@ez-kit/data-grid-react/features/all'
import { defaultOperators } from '@ez-kit/data-grid-react/operators'
import { messages as enMessages } from '@ez-kit/data-grid-react/messages/en'
import { messages as ruMessages } from '@ez-kit/data-grid-react/messages/ru'
```

`features/all` loads the complete feature set. It stays separate from both the root and
`features` entries so a composed grid can import only the features it needs.

## Feature composition

On TanStack Table v9 a table has only the features it was handed, so **`features` is a required field of `useDataGrid`** (and of `<DataGrid>` used without the hook). Build the set with `tableFeatures` from [`@ez-kit/data-grid-react/features`](../../core) — that entry point is the single import path for the stock features, the row-model factories, the named-function registries and the grid's own features, and it is deliberately **not** re-exported from this package's root.

```tsx
import {
	columnPinningFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	createSortedRowModel,
	rowSortingFeature,
	tableFeatures,
} from '@ez-kit/data-grid-react/features'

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

Registering a feature does not switch it on: `features` decides what exists, the config (`sorting: false`, `editing: { mode: 'row' }`) decides whether this grid uses it. Configuring a feature you did not register is not a compile error — it is a silent no-op, reported only by a development-mode warning from the core. A `defaults` layer — `createDataGrid({ defaults })` or a `DataGridOptionsProvider` — may state a set once for everything below it, where `features` is optional and merges like any other option; on the instance config it is required.

`columnVisibilityFeature`, `columnPinningFeature` and `columnSizingFeature` are **structural**, so open every set with them: the shell lays out a column grid, and it needs visibility, pin groups and widths to lay one out with. Omitting any of the three is a render-time `TypeError` — not a limitation waiting to be lifted, but the consequence of asking for a grid while withholding what a grid is made of. Everything else is genuinely optional: leave out `rowSortingFeature` or `editingFeature` and you get a grid that does not sort or edit. `feature-optionality.test.tsx` renders a grid missing each optional feature and asserts these three still throw, so that boundary is executable rather than asserted.

Composing a set governs **behaviour** — an unregistered feature contributes no state slice, no API and no work at runtime — **and it governs your bundle**. Measured against the built entry: `tableFeatures` alone costs 994 bytes, `rowSortingFeature` 998, a sorting-only set 1 035, and `editingFeature` 17 163, which is what a feature with a real implementation behind it weighs. The all-in set lives on its own subpath, `@ez-kit/data-grid-react/features/all`, precisely so that reaching it is a choice: while it sat on the main entry, each of those imports cost ~46 kB, because a top-level `tableFeatures({ …stockFeatures, … })` call is not something a bundler can drop.

## Drag and drop

The root exports the library-independent `DndAdapter` contract. The optional
`@ez-kit/data-grid-react/dnd-kit` entry supplies the shared implementation used by both kits.
Install its supported peers only when using that entry:

```bash
pnpm add @dnd-kit/react@^0.5.3 @dnd-kit/dom@^0.5.3
```

Bind the adapter explicitly when composing a bundle:

```tsx
import { adapter } from '@ez-kit/data-grid-react/dnd-kit'

const { DataGrid } = createDataGrid({ components, features, dnd: adapter })
```

Existing kit `/dnd` imports and the installed shadcn `components/data-grid/dnd` path
re-export this adapter. A custom adapter can still implement the same `DndAdapter` contract.
Ordinary entries do not import the drag libraries, including in their declarations.

With none bound, `useDndEnabled()` is `false` and no surface renders a handle, so drag is opt-in and
costs nothing when unused. Bind one and three surfaces drag: table rows — including in a virtualized
body — column headers, and the column panel. A drag is operable from the keyboard (the handle is the
activator, `Space` or `Enter` picks up, the arrows move, `Space` or `Enter` drops, `Escape` cancels)
and is announced through a live region whose text comes from the `messages` catalogue, so it
translates with everything else.

Full contract: [Drag and drop](https://ez-kit-docs.vercel.app/docs/data-grid/drag-and-drop).

## Column filters

- `<DataGrid.FilterPanel />` renders a chip per filterable column in column order.
- `<DataGrid.Filter id='status' />` renders the filter chip for one column.
- `useFilters()` and the panel's render function expose each column's `FilterModel` and the
  panel's whole `value` with a `setValue` that writes it in one state change.
- `<DataGrid.ActiveFiltersBar />` shows removable chips for active filters.

Full guide: [Filtering](https://ez-kit-docs.vercel.app/docs/data-grid/filtering).

## State persistence

`extractState` / `parseState` (Layer 1 utilities) and `useExtractedState` (Layer 2 reactive hook) let you serialize grid state to the URL or storage and rehydrate it. `parseState` is defensive against malformed/untrusted input and never throws.

## Debugging

Pass `debug: { debugRows: true }` to `useDataGrid()` for row diagnostics in development.
To inspect the table in TanStack Devtools, set a unique `devtoolsKey` and register the returned
table with `useTanStackTableDevtools(table)`. [Devtools guide](https://ez-kit-docs.vercel.app/docs/data-grid/devtools).

## License

MIT

### Read-only form validation

`table.editing.validateValues(values)` and `table.creating.validateValues(values)` return
`ValidationCheckResult`: `{ status: 'valid' }`, `{ status: 'invalid', errors, formError }`,
or `{ status: 'cancelled' }`. `FormModalProps.validate(values)` exposes the same result in React.
Replace earlier `result === null` checks with an explicit status branch. Closing, restarting,
or cancelling validation promptly settles pending checks as `cancelled`, without writing form
state; an open form with no validator is `valid`. Schema validators still return errors or `null`.
Concurrent checks are not latest-only; active unexpected errors still reject.
