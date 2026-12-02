# 0032. Bulk deletion targets selected row IDs

- Status: Accepted
- Recorded: 2026-12-01
- Related: [0030](./0030-grid-mutation-sessions-and-bulk.md), [0031](./0031-query-collections-and-ui-connectors.md)

## Decision

Bulk deletion passes every selected row ID to one handler. A confirmation stages the exact IDs
used for its count, and a successful operation deselects only those IDs in its original dataset.
Selection owns optional original record retention through `selection.keepRows` and
`state.rowSelectionData`. The bulk handler receives known original records as `originalRows`
keyed by ID when retention is enabled. Missing originals leave the target IDs valid.

## Context, rationale and rejected alternatives

The previous implementation intersected the selection with the current row model. This silently
omitted selected records on other pages, even when the API could delete them by ID. TanStack Table
already tracks the IDs across pages. The row instances passed by the existing `rows` field remain
bounded by the current row model.

Retained records belong to selection and can also support other actions. The grid keeps the latest
known record for each selected ID. Controlled state can provide records for selected IDs the grid
has never loaded. Only currently selected IDs retain records, and persistence continues to handle
shareable view state and optional selection IDs.
