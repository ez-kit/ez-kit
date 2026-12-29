# Batch CRUD with a row-ID overlay

**Draft for review.** Based on the [architecture audit](audit.md). “Durable” marks proposed
long-lived decisions for ADR review before archival. This document describes the intended API.

## 1. User contract

Save in a batch-enabled form validates and stages one edit. The ActionBar shows pending records
across pages. Review lists every change. Apply writes the complete set once. Reset discards pending
writes. An immediate action still invokes its own handler and can refresh the data at any time.

```tsx
<DataGrid
	features={features}
	data={users}
	columns={columns}
	getRowId={(user) => user.id}
	selection
	creating={{ batch: true, mode: 'row' }}
	editing={{ batch: true, mode: 'cell' }}
	deleting={{
		onDelete: ({ rowId, signal }) => api.remove(rowId, signal),
		bulk: {
			confirmation: true,
			onDelete: ({ rowIds, signal }) => api.removeMany(rowIds, signal),
		},
	}}
	batch={{
		onApply: async ({ created, updated, deleted, signal }) => {
			await api.saveChanges({ created, updated, deleted }, signal)
		},
	}}
/>
```

The example assumes string user IDs and an application-owned API. The grid calls `onApply` once
per submission. The application owns HTTP, atomicity, authorization, idempotency and cache updates.
A mutation can invalidate cache tags automatically on success. A local store can publish its next
array directly. The application decides when to invalidate, how to handle read errors and when to
pass updated `data` to the grid.

### Durable D1 — Per-operation routing

Normalize the factory, provider and grid options first. Resolve each enabled operation as immediate
or staged. Keep existing modes, field settings, defaults, validation and confirmation. A boolean
top-level CRUD option still follows the inherited configuration. An absent strategy and handler
leaves that operation disabled. A batch config by itself enables no CRUD operations.

| Operation   | Immediate                | Staged                                       |
| ----------- | ------------------------ | -------------------------------------------- |
| Create      | `onSave`                 | `batch: true`                                |
| Edit        | `onSave`                 | `batch: true`                                |
| Delete      | `onDelete`               | `batch: true`                                |
| Bulk delete | Explicit `bulk.onDelete` | `bulk: true` or enabled confirmation options |

Use discriminated unions with optional `never` for conflicting handlers. Preserve provider partial
types distributively. An explicit local strategy replaces inherited write handlers including nested
bulk handlers, retaining presentation defaults. Reject contradictory explicit settings. Validate
the resolved strategy in Core and React. Staging requires a callable `batch.onApply`, stable identity
and registered capabilities. Missing feature registration follows the existing dev warning policy.
Fail closed on invalid writes, including from untyped callers. Never silently reroute a staged write
to an immediate handler. Support all eight combinations plus disabled operations.

## 2. Core ownership and public surface

Register optional `batchFeature` through the v9 feature maps, `features` exports, `features/all`,
the widest grid type, kit feature sets and runtime guards. Keep implementation imports inside the
feature. Existing CRUD features dispatch through the installed instance API. Use shared normalization
in `createTableOptions` and the React defaults path before handler gating or system column decisions.

```ts
type BatchChanges<T extends object> = {
	created: Array<{ tempId: string; values: Partial<T> }>
	updated: Array<{ rowId: string; row: T; values: Partial<T> }>
	deleted: Array<{ rowId: string; row: T }>
}

type BatchConfig<T extends object> = {
	onApply: (
		input: BatchChanges<T> & {
			signal: AbortSignal
		},
	) => void | Promise<void>
}
```

For existing rows, `row` is the source captured at the first outstanding change. The consumer
can use it to build API payloads and implement version checks. For creates, the grid generates a
stable local `tempId` and stores submitted fields as `Partial<T>`. The application owns domain IDs.
The grid requires no row factory, synthetic domain defaults or temporary-to-server ID mapping.

| Headless entry                                    | Proposed behavior                                                                                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `table.batch.get()`                               | Readonly snapshot of all changes in first-touch order within each operation                                                                                  |
| `isDirty()`, `getPendingCount()`, `isApplying()`  | Derived answers for the bar and custom controls                                                                                                              |
| `getRowStatus(id)`, `isCellChanged(id, columnId)` | Created, updated, deleted or clean and field-level indicators                                                                                                |
| `getRowValues(id)`                                | Return `Partial<T> \| undefined`. Use draft values for creates, the effective row for loaded records and the captured source plus patch for off-page changes |
| `apply()`                                         | Return `Promise<void>`. Await the handler and propagate failures                                                                                             |
| `reset()`, `resetRow(id)`, `restoreRow(id)`       | Discard all, discard one, or undo only a deletion                                                                                                            |

### Durable D2 — A transient write set scoped to one dataset

Use one `batch` slice, readable through selectors. Keep private coordination (abort controllers,
in-flight promises, generation and row-view caches) on the instance. Use the existing slice helpers.
A single ID has one entry. Use immutable, collision-safe keyed storage supporting arbitrary string IDs
and stable per-entry references. Counts cover distinct entries. Retain the following information.

- **Created** holds only the temporary ID and partial values. Derive previews at render time.
- **Updated** holds first source, field patch and original field baselines.
- **Deleted** holds first source and an optional previous update for Restore. Only the deletion is sent.
- The public slice contains `created`, `updated`, `deleted` and `isApplying`. Derive counts and dirty state.

Use a stable `getRowId` for persisted records. Require unique, nonempty IDs outside the reserved
temporary prefix. Never call this resolver on drafts. The consumer guarantees stability across
pages and marks identity fields read-only. Retain staged changes across data replacement, paging,
sorting and filtering. The application decides when the business context changes and can call
`table.batch.reset()` or remount with a new React key. Keep a pending entry's original strategy
until it is applied or discarded.

V1 is grid-owned. Exclude batch from seeds, external control, parsing and extraction, including
explicit key lists. Guard the controlled write-back path so replaying a whole table snapshot cannot
resurrect writes. Keep ordinary state notifications observable. Query draft emission must still
defer only its three query axes. Fetch from query keys, never from arbitrary state notifications.
A full table reset tears down in-flight work, advances the generation and clears the write set.
Unmount invalidates late callbacks.

## 3. Overlay and editor behavior

### Durable D3 — Project existing rows at the display boundary

1. Build the ordinary TanStack model from consumer data and existing row ordering. Use committed
   values for sorting, grouping, filters, facets, aggregates, pagination, automatic flashing and drag.
   Local edits alone cannot move a row. A new query or server refresh can.
2. Resolve a displayed leaf by ID against the latest source. Overlay its own changed fields,
   including explicit null or undefined. Distinguish missing keys from cleared fields. Memoize by
   base record, patch identity, row index and column definition. Untouched records retain identity.
3. Keep TanStack `row.original`, `row.getValue`, `cell.getValue`, row models and existing raw row
   arguments authoritative for committed records. Expose effective values via the headless API and
   the Cell render argument `value`. Feed the same effective record and value to view props,
   class callbacks, item lookups and editor seeds. Custom children reading raw TanStack methods
   opt into committed data. Document this distinction for row props, exports and custom actions.
4. For direct fields map column ID to the actual top-level accessor key, including aliases, in both
   directions. Evaluate read-only computed accessors against the effective record and current index.
   In v1 reject writable computed, nested or ambiguous duplicate field mappings in staged forms.
   Require explicit opt-out for those columns. Never infer an inverse accessor. Keep group summaries
   read-only. Validate mappings again if columns change while pending and retain incompatible work for Review.
5. Subscribe Row to its status and Cell to its projection. Cross-field views and computed cells can
   depend on any edited field of that row. Avoid projecting the entire page on each keystroke.
   Invalidate affected projections on prop changes and `setData` through model publication. Use
   selector comparisons for counts. Review subscribes to full entries only while open.

### Commit rules

Use the existing form pipeline. At start capture source, effective form seed and field mapping.
On Save validate the existing form shape, then diff submitted fields against the open seed with
`Object.is` by default. Treat object values as immutable replacements. Map changed keys into a
domain patch and merge with the existing patch. A field restored to its baseline drops out,
revealing the latest server value. An empty patch removes the update. Keep the first source
through further edits. Immediate saved rows retain their existing handler payload.

Only a successful local form commit enters the batch. Each form runs its own configured validator
once per commit. Keep the existing editor lifecycle during page changes. Bind any pending commit
to the captured ID and invalidate stale work on cancellation. Review contains staged changes only.
The application owns navigation prompts, cross-record validation and conflict resolution.

| Sequence                          | Effective result                                                               |
| --------------------------------- | ------------------------------------------------------------------------------ |
| Create → Edit draft → Save        | Replace the same entry in `created` through the creation form                  |
| Create → Remove                   | Discard the entry locally through `resetRow(tempId)`                           |
| Edit → edit another field         | One patch containing both field changes                                        |
| Edit → staged delete → Restore    | Recover previous patch and first source                                        |
| Edit → immediate delete           | Keep patch until delete succeeds, then remove it                               |
| Deleted → edit or repeated delete | Disable the action and reject imperative edit or skip duplicate delete         |
| Reset row                         | Drop its complete entry including prior edits. Show latest source if available |

### Durable D6 — Temporary rows use the creation form and a built-in preview (option C)

Render one `BatchCreatedRow` per staged create, keyed by `tempId`. Share column ordering,
visibility, width, pin geometry and system-column alignment with `CreatingRow`. Keep drafts outside
TanStack row models. Never cast partial values to T or construct a detached TanStack row.

Expose `batchRows` in the body parts after the active creation form and before pinned top rows.
Include the band in default and virtual layouts, even when the current query is empty or loading.
Measure its height for sticky offsets and virtual scrolling. Keep previews accessible across pages
and filters. Exclude them from row counts, sorting, grouping, aggregate values, center indexes,
infinite loading thresholds, drag, row pinning and expansion. A custom Body can place the supplied
part. Provide Edit and Remove even in a create-only layout without a row-actions column.

| Preview input                               | Built-in display                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| Direct field or alias                       | Read the mapped field from the partial values. Preserve zero and false   |
| Text, number, boolean or date               | Use safe value-only formatting from the kit                              |
| Select or badge                             | Use a known static label or the scalar value. Skip row-dependent lookups |
| Missing, computed or unsupported value      | Show a placeholder. Never evaluate an accessor function on a draft       |
| Selection or other model-only system column | Reserve alignment space without a control                                |

V1 previews use only built-in formatting. Skip custom views, cell render functions, row props,
class callbacks, custom row actions and predicates requiring a full record. Review uses the same
safe formatting for creates. Standard creation editors remain available when the form opens.

- **Edit** opens the configured creation form with the saved values and target temp ID, including
  when ordinary editing is disabled or immediate. Seed from the stored draft without rerunning
  defaults. Use the existing row, modal or pin-row surface. Run only `creating.validate` on Save.
  Replace the staged values atomically, retaining order and ID. Validation failure preserves the
  previous preview and keeps the editor open. Cancel restores the previous preview.
- **Single active form.** Disable switching drafts while another create form has unfinished input.
  A pristine pin-row can edit a draft and returns to a fresh entry after Save or Cancel. Provide
  Cancel when revising a staged draft in pin-row mode. Disable removal of the active target until
  the editor closes. A full table reset invalidates its pending commit.
- **Remove** is local even with deleting disabled. It calls neither delete handler and creates no
  deletion entry. After successful Apply, canonical rows enter through consumer-supplied data.
- **Selection** covers model rows only. Drafts have no checkbox or range/select-all membership,
  contribute zero to selection counts and never enter selected rows, confirmations or bulk actions.
  Their count belongs to the batch section.

## 4. Durable D4 — Explicit bulk deletion

Bulk is a selection action inheriting the delete strategy. No separate bulk strategy flag.
Keep independent single and bulk confirmations. Scope this breaking migration separately so it can
ship before batch. Migrate the callers listed in the audit.

| Path                          | Immediate delete                                                                | Staged delete                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Single persisted row          | One `deleting.onDelete({ rowId, row, signal })`                                 | Stage one deletion                                                             |
| Multiple persisted rows       | One `deleting.bulk.onDelete({ rowIds, rows, signal })`                          | One state transition for the target set                                        |
| Temporary IDs passed directly | Ignore them. An empty target set makes no call                                  | Ignore them. Keep all creates intact                                           |
| Missing bulk handler          | Disabled unless configured. Reject enabled handler-free forms, including `true` | `true` and confirmation-only objects are valid. Reject supplied write handlers |

Use one resolver for both direct and UI paths. Compute a deduplicated ordered intersection of
requested IDs with executable persisted leaf rows. Exclude temporary IDs even in controlled selection. Retain the current
final-model scope for persisted targets. Exclude synthetic groups and already staged deletes.
Skip absent IDs and leave their selection intact. Across pages the user can stage each page's
deletes and apply all accumulated IDs together. Show the actionable count on Delete when it
differs from general selection. Never infer all records matching a server-side filter.

Keep the confirmation live until Confirm. Re-resolve at Confirm, then freeze targets for the
operation. Disable or close on zero targets. An explicit `bulk.delete(ids)` bypasses the dialog
only. Reject an unconfigured execution path without calling the single handler. On success
remove only affected patches and selection IDs, preserving unrelated changes and newly
selected rows. On rejection retain selection and local entries, surface the error and handle UI
promise rejection. The consumer owns rollback of any optimistic external data. An immediate
delete remains irreversible through batch Reset.

Protect only overlapping operations. While immediate deletion is pending, guard the target IDs
against editing or competing deletes. If any target has a pending patch, defer submission of the
whole batch until that deletion settles. Never silently omit a patch from Apply. Independent writes
can proceed. Reset can discard local entries without cancelling a server delete. On success remove
only the matching captured patches. Check instance generation, target identity and cancellation
before cleanup. Stage bulk deletion and selection cleanup in one reactive transaction, respecting
controlled selection handlers. Query draft Apply can independently clear selection.

## 5. Apply lifecycle

### Durable D5 — Apply submits staged changes only

`table.batch.apply(): Promise<void>` has a single callback boundary. The built-in bar and
imperative callers share the following rules.

1. **Prepare.** Concurrent Apply calls share one in-flight promise from the first asynchronous
   step. Wait for a cell commit already triggered by Enter or leaving the cell. On validation
   failure keep the field error and stop before submission. Never force-submit a form.
   Disable Apply while an unfinished row, modal or draft revision requires Save or Cancel, or
   a pending delete overlaps the batch. An untouched permanent creation row is ready. A direct
   call while blocked rejects with a local precondition error. With no staged work after any
   pending cell commit, resolve immediately.
2. **Submit.** Snapshot staged entries across pages and call `onApply` once with the changes and
   an AbortSignal. Set `isApplying` for the pending Apply, clear it on every exit. Protect the
   submitted entries from mutation, removal and reset. Keep unrelated immediate operations
   available. If new independent entries are staged during submission, preserve them on completion.
3. **Success.** Synchronous return or promise resolution clears only submitted entries. Render the
   latest supplied data. Old values can appear briefly until the application publishes fresh data.
   Data replacement during Apply updates the overlay base without acknowledging the write.
4. **Failure.** A synchronous throw or rejection retains the staged entries, releases locks and
   rejects the public promise with the original error. The built-in bar catches that rejection
   and can show a generic localized failure message. Leave error interpretation to the application.

Abort on teardown and ignore superseded completions. The consumer handles backend conflicts,
payload mapping, batch-wide validation, transaction semantics, retries, timeouts, idempotency
and cache invalidation. The handler reports the result of the write. A subsequent read failure
never reinstates acknowledged work. The grid has no network recovery state or automatic retry.

## 6. ActionBar, Review and integration

Extend the existing optional section props and render args. The single bar opens for selected rows,
dirty query draft, pending writes or an active Apply. Keep preset placement through
`useActionBarSlots` and the existing variant resolver. Do not mount another sticky anchor.

- Batch exposes `pending`, `isApplying`, `onReview`, `onApply` and `onReset`.
  Show counts across pages. Label the actions “Apply changes” and “Apply filters” distinctly.
  Batch works with selection off, `selection.bar: false` or no draft feature. Draft Apply resets
  selection per its existing contract. Batch Apply leaves query draft intact.
- Both kit blocks must handle zero selection beside batch, separators for any combination, inline
  and floating layouts, progress and keyboard focus. Escape closes Review first and restores focus.
  Preserve existing selection/draft dismissal semantics. A batch-only dismiss cannot reset writes.
- Review is an expandable, keyboard-accessible section hosted by the same bar. Compose existing
  primitives. Show labels, baseline and pending values, off-page status, Restore and Reset row.
  Render edited fields only, using column labels and safe text formatting. Never dump a complete
  source object. No GET is required. Keep actionable errors accessible to assistive technology.
- Publish semantic row and field attributes such as `data-batch` and `data-batch-changed`. Both kits
  own paint, including readable deletion marks and changed-field indicators. Keep controls accessible
  without color. Use both message dictionaries, avoid new required DI slots, update the shadcn
  registry through its normal source blocks. Custom bars must render the new section or expose the
  headless commands elsewhere.

## 7. Delivery and proof

| Increment            | Acceptance checks before moving on                                                                                                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explicit bulk delete | Type tests for handler-free immediate forms. Direct and confirmed paths, live page changes, duplicates, zero targets, rejection and retry. Exactly one bulk call and zero single calls. Migrate docs and release separately with breaking guidance                                           |
| Core write set       | Run all eight strategies through both constructors, provider defaults, disabled features and direct APIs. Verify applying state, first source retention, restore vs reset, signals, full reset and no persisted or replayed batch                                                            |
| Existing rows        | Verify row, modal and cell editing, field aliases, computed views, dynamic items, retained JSX and custom cells. Verify overlays after paging and refetch                                                                                                                                    |
| Temporary rows       | Create with missing required domain fields. Assert no full-record callbacks. Exercise Edit, Save, Cancel, invalid input and Remove in every creating mode, with editing/deleting disabled or immediate. Verify stable temp IDs, single validation and no duplicate creates                   |
| Selection boundary   | Test select-all, ranges, controlled IDs, prompts and direct bulk calls in both delete modes. Temporary entries always survive bulk delete. A temp-only target set produces zero calls                                                                                                        |
| Both kits            | Drive all three sections concurrently, keyboard Review, deleted row Undo, empty data, sticky offsets, virtual scrolling, infinite footer and DnD. Check a batch-only bar with no selection feature                                                                                           |
| Synchronization      | Verify delayed cell validation, blocked forms, concurrent Apply, independent vs overlapping deletes, new changes during Apply, reset and late results. Assert one call per submission, original rejection propagation, retained work on failure and no replay after background read failures |
| Cost and release     | Measure per-row render counters, virtual window size and batch-disabled bundles against baseline. Run existing tree-shaking, registry, persistence, docs and browser guards. Publish mixed-mode and server-pagination examples and changesets for affected released packages                 |

### Cross-page acceptance scenario

Start on page one. Edit ID 2, mark 4 for deletion, create a temporary row. On page two edit 8.
A refetch moves 4 to page two, changes an untouched field of 2 and replaces the rest of page one.
Expect the new field on 2 and its pending edit together. Show 4 marked wherever it appears. If all IDs
move, Review still shows four entries. Apply sends one create, two patches and one deletion once.
Repeat with immediate deleting and staged creating/editing. Delete 4 immediately and refetch.
Expect exactly one delete call and a subsequent Apply with only the create and two patches.

### V1 boundaries

Direct-field writes and grid-owned transient state cover this release. Defer inverse accessor
mappings, controlled persistence, per-cell undo, multi-step history and partial success handling.
Temporary previews exclude custom renderers, selection and bulk delete. Applications own navigation,
dataset boundaries and server-specific recovery.
