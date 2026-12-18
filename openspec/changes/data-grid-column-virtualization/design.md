# Design

## Context

Table currently treats any virtualization config as row windowing. VirtualBody fixes row heights, Row creates RowProvider inside its container, and EditingCell owns document listeners and mount focus. These boundaries prevent independent axes, custom row roots and safe editor eviction.

## Decisions

### Durable — The grid owns iteration

Body supplies { row }, Row supplies { cell }, Header and Footer supply { headerGroup } and { footerGroup }, and their row components supply { header }. Keep Table as the structural shell and remove collection arrays from its callback. Keep explicit row on Row and cell on Cell. Derive the cell's row from cell.row. Preserve leaf content. The grid supplies stable keys and computes positions from the complete visual order. Neither arbitrary extra cells nor independent per-row ordering are supported.

Create a keyed row scope in both body paths above the element returned by the item callback. A component returned by that callback can call useDataGridRow(). The built-in Row and a custom row share one rowProps implementation for consumer props, composed refs, measurement, pinning, drag registration, keyboard handlers and ARIA. Subscribe within the scope to the inputs it renders, including retained JSX. Avoid double registration. Preserve standalone Row by creating a scope when absent.

Use a compatible row host. A native tbody requires tr and cells. Verify the collection primitive and ref forwarding in HeroUI before relying on a custom host. A div is only valid in a compatible non-table tree. Test this boundary in both kits first.

### Durable — One scrollport and independent windows

Normalize each axis independently, including defaults and enabled flags. Use the actual scrollport ref. Only row virtualization selects the definite-height shell. Derive logical start, center and end from the visual leaf order. Subtract pinned extents from available space. Use one center range shared by all surfaces, stable IDs and full-width geometry, including gaps for omitted tracks. Publish range changes through narrow subscriptions. Never scan all columns per row on a scroll frame.

Reuse the sizing rules in column-size-vars.ts. If all floors fit, keep the full adaptive template. On overflow verify floor widths against the browser, including capped tracks, fractional pixels and scrollbar changes. Freeze widths for resize using geometry for absent headers. Preserve the first visible center ID and inline offset through structural changes, falling back to the nearest surviving neighbor. Compute grouped header intersections from full spans. Keep a deterministic bounded initial range for SSR and hydration, then measure.

### Durable — Measure mounted rows lazily

With row.dynamic enabled, observe mounted rows via ResizeObserver. Replace the initial estimate with the first real measurement, even when smaller. During horizontal window changes keep the largest observed height per row ID as a minimum. Publish changes through resizeItem and compensate for growth above the viewport. Reset affected minima and virtualizer measurements together on content, typography, density, width or visibility changes. Prune removed rows. Avoid resetting on sort or scrolling. Fixed mode retains existing sizing and incurs no dynamic observation.

### Durable — Editing survives editor eviction

Reuse editing.values, errors and active edit identity. Preserve creation state separately. Keep any necessary unparsed built-in input text scoped to the edit session and field, clear on session end, and avoid persisting DOM state. Custom editors must publish restorable values through their controlled contract. Component-local state, native selection and an active IME composition cannot be reconstructed from a parsed value alone.

Move cell commit, cancel and outside interaction handling to a mounted session owner. Distinguish eviction and internal focus transfer from deliberate exit. Focus on explicit entry only. Keep the logical address, move lost focus to a stable grid target when necessary and avoid stealing focus on remount. Protect ongoing IME composition until compositionend and preserve the active drag source through drop or cancellation. Close anchored menus when their anchor leaves. Preserve pending filter work under existing debounce rules.

### Durable — ID-based scroll commands

Expose stable React table.scroll.toRow(id, options?), toColumn(id, options?) and toCell(rowId, columnId, options?) returning void. Default to auto alignment and instant behavior. Accept start, center, end and auto, with per-axis align for cells. Support smooth with instant fallback for uncertain measurements. Resolve against the current visible model, respect sticky insets and RTL, skip pinned axes and ignore missing or off-page targets without partial cell movement. Never change focus, paging, filters or visibility. Cancel stale corrections on user input and unmount.

## Risks and verification

Treat custom HeroUI rows, raw numeric input, browser focus events and adaptive widths as early experiments. Compare model allocation separately from DOM work. Follow ADRs 0001, 0004, 0006, 0008, 0013, 0014, 0025 (DnD) and both grid ADRs 0026. Record durable decisions as ADRs before archival.
