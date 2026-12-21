# 0042. Grid edit sessions outlive their rendered editor

- Status: Accepted
- Recorded: 2026-12-14
- Related: [0026-filter-input-commit-policy](./0026-filter-input-commit-policy.md), [0040-grid-virtualization-axes](./0040-grid-virtualization-axes.md)

## Decision

The mounted grid owns edit-session interaction and retains the logical address, values, validation state and any required raw input through editor eviction. Scrolling does not commit or cancel. Explicit editing actions retain their normal behavior. An editor remount reads controlled session values without taking focus. Creation remains independent.

## Context, rationale and rejected alternatives

The window can remove an active cell as the user scrolls. A listener tied to the editor would disappear with it, and treating unmount as a deliberate edit exit would save or discard changes during scrolling. Keeping the session with the grid lets it distinguish outside interaction from mounting and unmounting. Controlled editors can restore the values they published. Private local state and native selection belong to the live control, and active input method composition requires protecting the live input until composition ends.
