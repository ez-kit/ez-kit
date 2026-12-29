# @ez-kit/docs

## 0.3.8

### Patch Changes

- Updated dependencies [5bf737f]
- Updated dependencies [ba0accf]
- Updated dependencies [ba0accf]
- Updated dependencies [ba0accf]
- Updated dependencies [ba0accf]
- Updated dependencies [d61d9b1]
- Updated dependencies [a94f874]
- Updated dependencies [3e0c9bc]
  - @ez-kit/qc-react@0.3.0
  - @ez-kit/data-grid-core@0.20.0
  - @ez-kit/data-grid-react@0.23.0
  - @ez-kit/data-grid-heroui@0.18.0
  - @ez-kit/zu-store@1.4.0
  - @ez-kit/va-store@1.5.0
  - @ez-kit/form-react@0.7.0
  - @ez-kit/form-heroui@0.8.0
  - @ez-kit/form-shadcn@0.7.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.3.7

### Patch Changes

- 27215f3: Connect the Query Source Data Grid example to a demo HTTP API. Cover refresh failures and retries, bulk deletion across pages, and reporting partial success in both UI kits.
- Updated dependencies [da031f6]
- Updated dependencies [e7d7c1e]
- Updated dependencies [e7d7c1e]
- Updated dependencies [9962ff7]
- Updated dependencies [050a7b8]
  - @ez-kit/overlay-react@0.2.0
  - @ez-kit/form-heroui@0.7.1
  - @ez-kit/form-shadcn@0.6.1
  - @ez-kit/va-store@1.4.1
  - @ez-kit/data-grid-core@0.19.0
  - @ez-kit/data-grid-react@0.22.0
  - @ez-kit/data-grid-heroui@0.17.0
  - @ez-kit/qc-react@0.2.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.3.6

### Patch Changes

- Updated dependencies [5e906fb]
  - @ez-kit/form-react@0.6.0
  - @ez-kit/form-heroui@0.7.0
  - @ez-kit/form-shadcn@0.6.0

## 0.3.5

### Patch Changes

- Updated dependencies [80d6842]
- Updated dependencies [b3d4acb]
  - @ez-kit/overlay-react@0.1.0
  - @ez-kit/data-grid-core@0.18.0
  - @ez-kit/data-grid-react@0.21.0
  - @ez-kit/data-grid-heroui@0.16.1
  - @ez-kit/data-grid-shadcn@0.2.0
  - @ez-kit/qc-react@0.1.1

## 0.3.4

### Patch Changes

- d90d79b: Add a release archive and package changelogs to the documentation. Link each published package version to its changelog within the relevant documentation section and add Releases to each section's sidebar.
- 35e9d42: Refresh the landing page with a floating header and scroll reveals. Improve documentation navigation, mobile package switching, and the table of contents, and remove direct references to repository source files.
- 4f9177c: Add a TanStack Form Devtools guide with an interactive form for both UI kits. Show how to identify mounted forms by `formId` and enable debugging logs.
- Updated dependencies [4d4b2bd]
- Updated dependencies [948d2ef]
- Updated dependencies [0b68f10]
- Updated dependencies [a214b41]
- Updated dependencies [eb9f79e]
- Updated dependencies [d0af886]
- Updated dependencies [c3ec6d5]
- Updated dependencies [e467391]
- Updated dependencies [95728f9]
- Updated dependencies [d0af886]
- Updated dependencies [13fa65e]
- Updated dependencies [fc46ace]
- Updated dependencies [bc50d51]
- Updated dependencies [e467391]
- Updated dependencies [e467391]
- Updated dependencies [9ef8578]
- Updated dependencies [e5192bf]
- Updated dependencies [db7c850]
- Updated dependencies [4cda640]
- Updated dependencies [80b6f61]
- Updated dependencies [6a80f60]
  - @ez-kit/query-react@0.3.0
  - @ez-kit/qc-react@0.1.0
  - @ez-kit/data-grid-core@0.17.0
  - @ez-kit/data-grid-react@0.20.0
  - @ez-kit/data-grid-heroui@0.16.0
  - @ez-kit/va-store@1.4.0
  - @ez-kit/zu-store@1.3.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.3.3

### Patch Changes

- 90f56b5: Add interactive pagination refetch overlay examples to the data-grid Fallbacks documentation, with React Query setup, initial loading guidance, and virtualized fallback and pagination demos.
- Updated dependencies [d323459]
- Updated dependencies [2e4eaa3]
- Updated dependencies [5a88fc2]
- Updated dependencies [05f0ede]
- Updated dependencies [3ea0a80]
- Updated dependencies [f46a151]
- Updated dependencies [f46a151]
- Updated dependencies [47c8f82]
  - @ez-kit/data-grid-react@0.19.0
  - @ez-kit/data-grid-heroui@0.15.0
  - @ez-kit/query-react@0.2.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.3.2

### Patch Changes

- f6619f9: Add the optional `@ez-kit/data-grid-react/dnd-kit` entry and share its adapter between UI kits. Preserve existing kit adapter exports and the shadcn drag registry item while keeping drag peers optional for ordinary grids.
- 41bd1b9: Add snapshot-based useSelector for standalone Valtio proxies and context/cached stores, with Object.is equality by default and optional isEqual. Subscribe now supports selector and isEqual props while retaining automatic property tracking when no selector is provided.
- Updated dependencies [f6619f9]
- Updated dependencies [f6619f9]
- Updated dependencies [41bd1b9]
  - @ez-kit/data-grid-core@0.16.1
  - @ez-kit/data-grid-react@0.18.0
  - @ez-kit/data-grid-heroui@0.14.1
  - @ez-kit/va-store@1.3.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.3.1

### Patch Changes

- 53c2de3: Update the TanStack, React, UI and documentation dependencies and refresh build and test tooling. Fix vulnerable transitive dependencies where compatible patched releases are available.

  The optional data-grid drag adapters now require `@dnd-kit/react` and `@dnd-kit/dom` ^0.5.3. Update both packages when using the HeroUI `/dnd` entry or the shadcn drag registry item.

- Updated dependencies [dc39509]
- Updated dependencies [53c2de3]
  - @ez-kit/data-grid-core@0.16.0
  - @ez-kit/data-grid-react@0.17.0
  - @ez-kit/data-grid-heroui@0.14.0
  - @ez-kit/form-react@0.5.1
  - @ez-kit/form-shadcn@0.5.1
  - @ez-kit/twc@0.1.1
  - @ez-kit/data-grid-shadcn@0.2.0
  - @ez-kit/form-heroui@0.6.1

## 0.3.0

### Minor Changes

- 7a74c6c: Cell flashing: a cell whose value changes gets a short highlight that fades out, for grids fed by polling or a socket. Register `cellFlashingFeature` and turn it on with `flashing` on the grid; a column's own `flashing` overrides it either way (`false` keeps a column such as an `updatedAt` stamp dark), and its object form sets `flashDuration` / `fadeDuration` and an `equals` for values that are fresh objects on every update. `table.flashCells({ rowIds, columnIds, status })` flashes rendered cells on demand. A flash has a status — `'default' | 'success' | 'warning' | 'error'` — that sets its colour: a column's `flashing.status(previous, next, row)` picks it for automatic flashes (a price that rose in green, one that fell in red), and `flashCells` takes one directly. A flash is not table state: it never reaches `onStateChange` or persistence, and re-renders only the cells that flash. Cells carry `data-flash="flash" | "fade"` and `data-flash-status`; both kits paint the highlight with one token per status, `--dg-flash-background` and `--dg-flash-{success,warning,error}-background`.
- ec74db5: Document the form factory's new shape. The kit contract page now describes `FormElement`, the open
  `fields` and `components` registries, the kit's `sets.ts` / `form.tsx` split and the `/* @__PURE__ */`
  delegating-export rule; `createSchemaForm` is documented where a schema document reaches a custom
  field, and a document that needs a component nobody passed is documented as a named error before the
  first render. Submission documents `form.Submit` and its five render props, Composition gains
  `FormProvider` / `useFormContext` and the `FormInstance<V, typeof fields, typeof components>`
  spelling for a subset, and the arrays API notes that a kit's `ArrayField` carries `ArrayField.Item`.

  Native API now documents `form.Field`, which binds a control of your own, and `form.NativeField`,
  TanStack's field, on the form, on groups and on array entries; Composition documents the optional
  type argument of `useFormContext`.

  Submission documents the dirty-state recipes: resetting after a save, late initial values and a
  `beforeunload` warning while the form is dirty.

  The kit contract, Native API, Fields and Custom fields pages document `data-form-id`, the form id
  every field wrapper carries beside `data-field`.

  A new Server actions page shows a form submitting to a real server action, with `serverErrors` from
  `useActionState`, and states that the form needs JavaScript; an end-to-end test checks that a
  server-rendered form hydrates without errors in both kits.

  Submission documents focus on the first error and server errors (`serverErrors`,
  `form.setServerErrors`); Searchable selects documents the source's debounce and minimum length.

  Submission no longer warns that `formApi.reset()` keeps server errors: every submit and reset
  clears them.

  Composition is rewritten around the three helpers' roles: `withForm` (a part of one form, form from
  context), `withFieldGroup` (a block with its own fields, rules and submit, placed by path or map) and
  `form.FormGroup` (a branch with its own check and submit), with live examples of a profile form and a
  sign-up form, the coordinates rule and where to put a rule.

### Patch Changes

- Updated dependencies [7a74c6c]
- Updated dependencies [3f778c2]
- Updated dependencies [3bdd24c]
- Updated dependencies [a394b7e]
- Updated dependencies [dda2e5b]
- Updated dependencies [c53a0af]
- Updated dependencies [c143f83]
- Updated dependencies [5c8b8fa]
- Updated dependencies [1290e36]
- Updated dependencies [f24e405]
- Updated dependencies [5545349]
- Updated dependencies [c143f83]
- Updated dependencies [0aaba69]
- Updated dependencies [b50eb0b]
- Updated dependencies [8aee311]
- Updated dependencies [ad434e0]
- Updated dependencies [299f1d3]
- Updated dependencies [1bda12e]
- Updated dependencies [15c6d9c]
- Updated dependencies [1bda12e]
- Updated dependencies [a27cd8c]
- Updated dependencies [bf06e11]
- Updated dependencies [576593e]
- Updated dependencies [bfe01fe]
- Updated dependencies [0151ca6]
  - @ez-kit/data-grid-core@0.15.0
  - @ez-kit/data-grid-react@0.16.0
  - @ez-kit/form-react@0.5.0
  - @ez-kit/form-shadcn@0.5.0
  - @ez-kit/form-heroui@0.6.0
  - @ez-kit/form-core@0.5.0
  - @ez-kit/query-react@0.1.0
  - @ez-kit/data-grid-heroui@0.13.2
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.2.5

### Patch Changes

- Updated dependencies [b744e27]
  - @ez-kit/data-grid-core@0.14.0
  - @ez-kit/data-grid-react@0.15.0
  - @ez-kit/data-grid-heroui@0.13.1
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.2.4

### Patch Changes

- Updated dependencies [8e3e38f]
- Updated dependencies [183f49e]
- Updated dependencies [14a19c8]
- Updated dependencies [6e949bf]
- Updated dependencies [4769b43]
- Updated dependencies [9c89712]
  - @ez-kit/data-grid-react@0.14.0
  - @ez-kit/data-grid-heroui@0.13.0
  - @ez-kit/data-grid-core@0.13.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.2.3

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
  - @ez-kit/data-grid-heroui@0.12.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.2.2

### Patch Changes

- Updated dependencies [197ce6f]
- Updated dependencies [bb14a78]
  - @ez-kit/data-grid-core@0.11.0
  - @ez-kit/data-grid-react@0.12.0
  - @ez-kit/data-grid-heroui@0.11.1
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.2.1

### Patch Changes

- Updated dependencies [86caca6]
- Updated dependencies [ad4ae90]
- Updated dependencies [589a883]
- Updated dependencies [86caca6]
  - @ez-kit/data-grid-react@0.11.0
  - @ez-kit/data-grid-core@0.10.0
  - @ez-kit/data-grid-heroui@0.11.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.2.0

### Minor Changes

- bf064e9: Document drag and drop.

  Drag was built surface by surface with no page at all: its examples sat in the manifest, reachable
  only by URL and referenced from no `.mdx` — `verify-manifest-coverage.mjs` reported every one of
  them, and it does not run in CI so nothing failed. There is now a **Drag and drop** section of four pages:
  **Installation** (each kit's adapter and a first drag), **Rows** (the handle column, a handle of your
  own, with and without virtualization), **Columns** (the header, the column panel and RTL) and
  **API** (every option, component, key and message, in tables). Every drag example is on one of them,
  including five new row and column cases.

  The three ordering pages gain a pointer to it rather than a copy of it, since drag adds no option of
  its own — it is the fourth affordance over `ordering`, the one that moves something several places in
  a single gesture where the menus and `Alt+Arrow` move it one step.

  Two corrections ride along. `production.mdx` still said "drag reordering … not built yet". And
  `row-ordering.mdx`'s **What cannot move** list had been collapsed into one run-on paragraph, taking
  three of its five bullets and an example with it.

  Kit parity gains the two HeroUI drag limits: a header column does not drag while the column panel is
  open, and `Escape` during a panel drag can change the order without reporting it through
  `ordering.column.onChange` — the second is a defect, and an application persisting the order from
  that callback should know about it.

  The three examples that count commits now label the counter instead of rendering a bare `0` above
  the grid, which read as a glitch once they were on a page.

- eb46bc9: Serve the shadcn data-grid registry as two items, so a grid without drag never installs `@dnd-kit`.

  `https://ez-kit-docs.vercel.app/r/data-grid.json` is unchanged as a URL and still installs a single
  item — it carries neither `dnd.tsx` nor the two `@dnd-kit` dependencies that exist only for it. Drag
  has its own item at `…/r/data-grid-dnd.json`, carrying that file and those dependencies. It is still
  **one** command for a drag consumer: the drag item names the grid item as a registry dependency,
  which the CLI resolves, so both file sets and both dependency lists land in one run. Switching drag
  on is then the same one field it is on npm:

  ```tsx
  import { adapter } from '@/components/data-grid/dnd'

  export const { DataGrid } = createDataGrid({ components: allComponents, cellTypes, features, dnd: adapter })
  ```

  **Why two items rather than one, since the path is the argument.** The adapter was first left out of
  the payload altogether so that an optional peer stayed optional, and the cost of that was larger than
  it looked: this kit is not published to npm, so a file the registry does not copy cannot be imported
  at all — withholding it did not make drag optional on the shadcn path, it made drag impossible there.
  The answer to that is not a removal but a second item. Putting the adapter into the single item would
  work, and was built that way first, but it hands the install to every consumer whether they drag
  anything or not, because a `registry-item` carries one `dependencies` list and `shadcn add` installs
  all of it — there is no `peerDependenciesMeta` here. **That single-item arrangement is superseded and
  no release carries it**: the only item that mentions `@dnd-kit` is the drag item, and
  `apps/docs/test/registry-payload.test.ts` asserts the grid item mentions it neither in its
  `dependencies` nor inside any file's content.

  What the drag item costs a consumer who chooses it, measured rather than guessed: six packages,
  roughly 1.7 MB unpacked, one line in `package.json` — and **no bundle bytes**, since nothing reaches
  `dnd.tsx` unless you write `dnd: adapter`, so an unused module is tree-shaken like any other.
  Deleting the file and dropping the dependencies is supported and nothing in the grid item references
  either; the file's own docblock says so.

  **The npm path is untouched throughout.** `@dnd-kit/react` remains an _optional_ peer of both kits,
  and the guarantee that a kit root's bundle cannot reach it is still asserted.

  One thing to know for later: `shadcn add` copies verbatim and has no uninstall, and re-running a
  command does not drop a dependency an item no longer declares. So the split is what any future
  narrowing of the payload will have to reckon with — a dependency that reaches a consumer's
  `package.json` through the registry stays there until they remove the line by hand.

### Patch Changes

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
- Updated dependencies [845ad09]
- Updated dependencies [14ba3d6]
- Updated dependencies [fd8f55d]
- Updated dependencies [57def5d]
- Updated dependencies [cc18261]
- Updated dependencies [5d0bd8b]
- Updated dependencies [df96bef]
- Updated dependencies [9e8a879]
- Updated dependencies [16d63fa]
- Updated dependencies [c4ac267]
- Updated dependencies [03df900]
- Updated dependencies [0dc4733]
- Updated dependencies [a3c4aba]
- Updated dependencies [1abedfe]
- Updated dependencies [0c06604]
- Updated dependencies [e39e8c2]
- Updated dependencies [fbfc9b9]
- Updated dependencies [6827856]
  - @ez-kit/data-grid-core@0.9.0
  - @ez-kit/data-grid-react@0.10.0
  - @ez-kit/data-grid-heroui@0.10.0
  - @ez-kit/form-core@0.4.0
  - @ez-kit/form-react@0.4.0
  - @ez-kit/form-shadcn@0.4.0
  - @ez-kit/form-heroui@0.5.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies [1945534]
  - @ez-kit/zu-store@1.2.0
  - @ez-kit/va-store@1.2.0

## 0.1.2

### Patch Changes

- Updated dependencies [8805e0b]
  - @ez-kit/zu-store@1.1.0
  - @ez-kit/va-store@1.1.0

## 0.1.1

### Patch Changes

- Updated dependencies [c35206c]
- Updated dependencies [ce829bb]
- Updated dependencies [cd20119]
- Updated dependencies [e047016]
- Updated dependencies [7386f53]
- Updated dependencies [c35206c]
- Updated dependencies [d2bac42]
- Updated dependencies [f3647db]
- Updated dependencies [755b7d4]
- Updated dependencies [da30181]
- Updated dependencies [c35206c]
  - @ez-kit/data-grid-react@0.9.0
  - @ez-kit/data-grid-heroui@0.9.0
  - @ez-kit/data-grid-core@0.8.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.1.0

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

### Patch Changes

- Updated dependencies [c5dcdc5]
- Updated dependencies [c5dcdc5]
- Updated dependencies [c5dcdc5]
- Updated dependencies [c5dcdc5]
  - @ez-kit/data-grid-core@0.7.0
  - @ez-kit/data-grid-react@0.8.0
  - @ez-kit/data-grid-heroui@0.8.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.0.12

### Patch Changes

- Updated dependencies [fa3470d]
- Updated dependencies [f5f9ca8]
- Updated dependencies [ec55356]
- Updated dependencies [4f772fe]
- Updated dependencies [ec55356]
- Updated dependencies [ec55356]
  - @ez-kit/data-grid-core@0.6.0
  - @ez-kit/data-grid-react@0.7.0
  - @ez-kit/data-grid-heroui@0.7.0
  - @ez-kit/zu-store@1.0.0
  - @ez-kit/va-store@1.0.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.0.11

### Patch Changes

- Updated dependencies [f41b16d]
- Updated dependencies [f41b16d]
- Updated dependencies [f41b16d]
  - @ez-kit/data-grid-react@0.6.0
  - @ez-kit/data-grid-heroui@0.6.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.0.10

### Patch Changes

- Updated dependencies [864da28]
- Updated dependencies [864da28]
- Updated dependencies [f12aac9]
  - @ez-kit/data-grid-core@0.5.0
  - @ez-kit/data-grid-react@0.5.0
  - @ez-kit/form-react@0.3.1
  - @ez-kit/data-grid-heroui@0.5.0
  - @ez-kit/form-heroui@0.4.0
  - @ez-kit/data-grid-shadcn@0.2.0
  - @ez-kit/form-shadcn@0.3.2

## 0.0.9

### Patch Changes

- Updated dependencies [a85577e]
- Updated dependencies [9a95f22]
  - @ez-kit/data-grid-core@0.4.0
  - @ez-kit/data-grid-react@0.4.0
  - @ez-kit/data-grid-heroui@0.4.0
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.0.8

### Patch Changes

- 71a834f: docs: browser specs for pagination

  `e2e/packages/data-grid/pagination/` — the footer's three display axes (`links`, `edges`,
  `label`) and the page-size selector's two placements, written once and run against both kits.
  Every press reads the rows back, so a control that renders but moves nothing fails.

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

- 71a834f: Fix the controlled-expanding example's row ids.

  It built its expanded map from the row index (`'0'`…`'3'`) while the grid keys a row by its `id`
  field when the data has one (`'1'`…`'4'`). "Expand all" therefore opened three of the four rows,
  left the last one shut, and wrote one id that matched no row — on the page that teaches a reader
  how to drive `state.expanded` from outside the grid.

- 71a834f: docs(data-grid): a live example for `chips: 'below'`

  The sentence documenting the chips strip's second position had no example under it, so the only
  way to see what `'below'` does was to build it. It now sits beside the auto-mount one, same grid
  and same filters, differing only in which side of the table the strip lands on.

- 71a834f: heroui: keep `data-row-id` on body rows

  The `Tr` adapter consumed the attribute — it read the value into React Aria's collection `id`
  and then dropped it — so `[data-row-id]`, documented as part of the react layer's row contract,
  selected nothing under heroui while working under shadcn. It is now passed through alongside
  the `id`; React Aria's own `data-key` is unaffected.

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

- 71a834f: data-grid-shadcn: the pagination footer is built from buttons, and its label has a name

  **The page controls are real `<button>`s.** The block built them from the vendored
  `PaginationLink`, which is upstream shadcn's href-driven control: an `<a>`. This grid pages by
  `onClick` and passes no href, and an `<a>` without one is not focusable and computes to the
  generic role — so the footer could only be operated with a mouse, announced nothing to a screen
  reader, and was "disabled" only as `aria-disabled` plus `pointer-events: none`, which no
  assistive technology reads off a generic element. The block now renders `Button` directly, with
  the native `disabled` attribute; `Button`'s base class already carries
  `disabled:pointer-events-none disabled:opacity-50`, so nothing looks different. Two
  consequences: prev/next take the `pagination-previous` / `pagination-next` slots heroui already
  uses (they were both `pagination-link`), and `data-active` is present-or-absent rather than
  `"false"` on every inactive link. `aria-current="page"` is unchanged.

  The vendored `components/ui/pagination.tsx` is untouched — `Pagination`, `Content`, `Item` and
  `Ellipsis` still come from it. A selector keyed on `a[data-slot="pagination-link"]` or on
  `[data-active="false"]` needs updating.

  **`data-slot="pagination-summary"` on the footer label.** heroui's footer text is a
  `Pagination.Summary` and reaches the DOM with that slot name; this kit's was an unnamed
  `<span>`, so the one piece of the footer a reader actually reads had to be found by position
  inside the nav. It now uses heroui's name.

  Both were found by the new browser specs for pagination, which drive the footer in both kits
  through one set of assertions.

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
  - @ez-kit/data-grid-core@0.3.0
  - @ez-kit/data-grid-react@0.3.0
  - @ez-kit/data-grid-heroui@0.3.0
  - @ez-kit/form-shadcn@0.3.1
  - @ez-kit/data-grid-shadcn@0.2.0

## 0.0.7

### Patch Changes

- Updated dependencies [3d5b53c]
- Updated dependencies [ff74e84]
  - @ez-kit/zu-store@0.8.0
  - @ez-kit/va-store@0.4.0

## 0.0.6

### Patch Changes

- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
- Updated dependencies [b0580ea]
  - @ez-kit/zu-store@0.7.0
  - @ez-kit/va-store@0.3.0

## 0.0.5

### Patch Changes

- Updated dependencies [ed0250e]
- Updated dependencies [9707040]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [fe267fa]
- Updated dependencies [fe267fa]
- Updated dependencies [ed0250e]
- Updated dependencies [fe267fa]
- Updated dependencies [fe267fa]
- Updated dependencies [7131953]
- Updated dependencies [fe267fa]
- Updated dependencies [c73fef9]
- Updated dependencies [c73fef9]
- Updated dependencies [ed0250e]
- Updated dependencies [f92d88b]
- Updated dependencies [a132c57]
- Updated dependencies [a132c57]
- Updated dependencies [2f7c40d]
- Updated dependencies [7c3ca6a]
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
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [5a6bf03]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [fd7c480]
- Updated dependencies [2264a8d]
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
- Updated dependencies [8c384e1]
- Updated dependencies [ed0250e]
- Updated dependencies [d825988]
- Updated dependencies [abaa123]
- Updated dependencies [1f068e5]
- Updated dependencies [79a6f4c]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [127139c]
- Updated dependencies [fd7c480]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [e93fa7d]
- Updated dependencies [ed0250e]
- Updated dependencies [a1bfede]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [fd7c480]
- Updated dependencies [ed0250e]
- Updated dependencies [ed0250e]
- Updated dependencies [a166bc0]
- Updated dependencies [1f068e5]
- Updated dependencies [ed0250e]
  - @ez-kit/data-grid-core@0.2.0
  - @ez-kit/data-grid-react@0.2.0
  - @ez-kit/data-grid-shadcn@0.2.0
  - @ez-kit/data-grid-heroui@0.2.0
  - @ez-kit/zu-store@0.6.0
  - @ez-kit/va-store@0.2.0
  - @ez-kit/form-core@0.3.0
  - @ez-kit/form-react@0.3.0
  - @ez-kit/form-heroui@0.3.0
  - @ez-kit/form-shadcn@0.3.0

## 0.0.4

### Patch Changes

- Updated dependencies [a7fbfac]
  - @ez-kit/va-store@0.1.0
  - @ez-kit/zu-store@0.5.1

## 0.0.3

### Patch Changes

- Updated dependencies [904d9df]
- Updated dependencies [77390a1]
- Updated dependencies [8b845e0]
- Updated dependencies [c76b87b]
- Updated dependencies [6cf77ea]
- Updated dependencies [03073ed]
- Updated dependencies [a705688]
  - @ez-kit/data-grid-react@0.1.1
  - @ez-kit/form-react@0.2.0
  - @ez-kit/form-shadcn@0.2.0
  - @ez-kit/form-heroui@0.2.0
  - @ez-kit/data-grid-heroui@0.1.1
  - @ez-kit/twc@0.1.0
  - @ez-kit/data-grid-shadcn@0.1.1

## 0.0.2

### Patch Changes

- Updated dependencies [005a133]
- Updated dependencies [f81d1af]
- Updated dependencies [98e9b0c]
- Updated dependencies [24bf599]
- Updated dependencies [1edda75]
- Updated dependencies [6c179f3]
- Updated dependencies [803b41b]
- Updated dependencies [146122e]
- Updated dependencies [a449e93]
- Updated dependencies [1edda75]
  - @ez-kit/data-grid-react@0.1.0
  - @ez-kit/data-grid-core@0.1.0
  - @ez-kit/data-grid-shadcn@0.1.0
  - @ez-kit/data-grid-heroui@0.1.0

## 0.0.1

### Patch Changes

- Updated dependencies [6bd6980]
- Updated dependencies
  - @ez-kit/zu-store@0.4.0
