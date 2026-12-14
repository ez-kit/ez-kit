# 0039. Grid-owned item composition

- Status: Accepted
- Recorded: 2026-12-14
- Related: [0006-composition-over-placement](./0006-composition-over-placement.md), [0026-composed-grid-reactivity](./0026-composed-grid-reactivity.md)

## Decision

The grid iterates and keys mounted row, cell, header and footer items. Composition uses per-item callbacks. Table keeps the structural layout and leaf renderers keep their default content and controls. A custom root acquires the row's composed props through `useDataGridRow()` and renders `RowCells` inside a compatible kit row host. Cell derives its row from `cell.row`.

## Context, rationale and rejected alternatives

An application mapping the entire row model used to take over the body, which bypassed the grid's virtual window and made it responsible for fallback states, pinned bands and loading. A component returned by a body item callback can own app-specific rendering while the keyed grid scope continues to provide selection, drag registration, measurement and accessibility. Header and footer rows use the same item model so the grid can apply consistent column geometry across surfaces.

Moving collection mapping into the grid also removes arbitrary extra cells and per-row ordering. Applications can preserve custom controls in declared data or system columns, and ordinary model collection methods remain available for calculations. HeroUI requires its compatible row primitive to register with React Aria. Shadcn permits a native table row with matching cells.
