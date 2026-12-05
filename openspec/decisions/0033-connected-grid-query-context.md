# 0033. Inline connected grids expose their collection result

- Status: Accepted
- Recorded: 2026-12-01
- Related: [0031](./0031-query-collections-and-ui-connectors.md)

## Decision

An inline `withQuery` DataGrid provides its unchanged `useCollectionQuery` result to
descendants through `useGridQuery()`. The connector owns the React context, and
`useDataGrid` continues to return the table.

## Context, rationale and rejected alternatives

Custom toolbars and error views need the active read's native `refetch` and status.
The connector already owns the observer and applied grid criteria. Passing its result
through context updates subscribers even when the table and child elements keep their
identity. The entire result keeps its existing field names and native read and mutation
objects. Adding a store or another observer would duplicate the existing publication
path. An explicitly supplied table forms a context boundary of its own.
