# 0047. JSON query fields

- Status: Accepted
- Recorded: 2026-12-25
- Related: [0033](./0033-snapshot-persistence.md), [0046](./0046-provider-url-observers.md)

## Decision

Search parameter storage infers one codec per selected initial field. Plain objects, empty
arrays and arrays of objects use JSON. Scalar fields and non-empty homogeneous arrays of
supported scalar values use their typed codecs. Invalid JSON or a mismatched root restores
the field default. Application schemas can validate the contents through `validate`.

## Context, rationale and rejected alternatives

An empty sorting array gives the adapter no sample item to infer a type from. A grid's
pagination object and filter values also need nested data. Encoding each structured field
independently keeps key ownership, default omission and recovery local to that field.
A single JSON document for the whole store would require a new key and change how stores
share a URL. Explicit per-field codecs would repeat information available from the defaults.

Only the application knows which column IDs or page sizes are valid. The grid tabs example
uses a schema for those constraints. The adapter stays independent of the grid and schema library.

Guards: `packages/store-persist/src/codecs/codecs.test.ts` and
`apps/docs/test/grid-tabs-persistence.test.tsx`.
