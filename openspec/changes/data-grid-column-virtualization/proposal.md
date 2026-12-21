# Virtualize data-grid columns and compose individual items

## Why

Wide grids currently mount every column in every rendered row. Custom row collections also bypass row windowing. The grid needs to own iteration so custom renderers can use the same geometry, identity and interaction rules as the defaults.

## What Changes

- **BREAKING** Replace collection callbacks with per-item callbacks. Remove the redundant row prop on Cell and collection-wide content from collection callbacks. Keep leaf content and static table layout composition.
- Support custom row roots through useDataGridRow().rowProps.
- Add explicit column virtualization, optional dynamic row measurement and table.scroll commands. Preserve row-only shorthand.
- Keep edit sessions alive across viewport changes. Allow editors to unmount.

## Capabilities

### New Capabilities

- `data-grid-virtualization` covers both axes, composition, geometry, scroll and edit continuity.

## Impact

One change on the current branch spans core types, shared React, both kits, examples, migration documentation and tests. Include downstream consumers and registry checks. Cell merging belongs to a future model-level change.
