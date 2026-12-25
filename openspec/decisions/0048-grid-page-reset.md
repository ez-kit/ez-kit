# 0048. Reset the page when the grid applies criteria

- Status: Accepted
- Recorded: 2026-12-25
- Related: [0029](./0029-query-grid-state-and-cache.md), [0031](./0031-query-collections-and-ui-connectors.md)

## Decision

Page-based grids reset the page in the same state update that applies sorting, column filters
or global search. `pagination.autoResetPageIndex` defaults to true even for manual pagination.
The base grid preserves the page on controlled state restoration and data refresh. The Query
connector respects the opt-out and an explicitly changed controlled page while retaining its
pending reset for criteria-only changes.

## Context, rationale and rejected alternatives

TanStack's native row-model reset runs when new data arrives. In a manual grid this can request
the old page with new criteria before requesting page zero. It can also overwrite the page
restored by browser navigation. Keeping the reset in the grid action lets a single
`onStateChange` drive a query and a history entry. Draft edits wait for Apply. Correction of
an out-of-range page using a reliable total is a separate policy.

This refines the reset ownership in ADR 0031. The connector retains the controlled criteria
contract for callers that supply a new filter while leaving the page index unchanged.
Regression coverage lives in the React grid page-reset tests, the connected pagination suite
and the docs grid tabs persistence test.
