# 0034. Column filters belong to columns

- Status: Accepted
- Recorded: 2026-12-10
- Related: [0018-column-config-layers](./0018-column-config-layers.md)

## Decision

Filter panels, standalone filters and active-filter chips resolve against filterable columns,
including hidden ones. Server query parameters without a column belong to application state.
This supersedes the part of ADR 0018 that described config layers on table-level filter fields.

## Context and rationale

`filtering.fields` registered server query parameters in the grid and stored their values in
`columnFilters` alongside actual column filters. That gave application-specific parameters a
second configuration path through the grid, with their own ID checks, model writes and list
resolution. A hidden column already supports the grid's filter controls when the field belongs
to the column model. Application-owned controls can supply any additional parameters directly
to the same server request.
