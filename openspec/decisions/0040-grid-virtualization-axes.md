# 0040. Independent grid virtualization axes

- Status: Accepted
- Recorded: 2026-12-14
- Related: [0004-logical-vs-physical-pinning](./0004-logical-vs-physical-pinning.md), [0008-layouts-and-optional-slots](./0008-layouts-and-optional-slots.md)

## Decision

Row and column virtualization are independent and share the grid's declared scrollport. Bare `true` enables rows only. The column window derives from full visual order and keeps pinned tracks, logical positions and full scroll extent. When the tracks fit, keep adaptive layout. Seed a bounded, deterministic column range for initial rendering and preserve the leading visible center column across layout changes where scroll bounds permit.

Core resolves the visual track model, range, clipped group spans and alignment from model and numeric inputs. The React adapter owns measurement, scrollport lifecycle, CSS placement and per-item rendering.

## Context, rationale and rejected alternatives

A column-only grid needs horizontal overflow without the row virtualizer's definite-height shell. Keeping both windows on the declared host makes direction, pinning and scroll bounds consistent with sticky surfaces. Where columns overflow, their ordered geometry supplies sizes for offscreen tracks and avoids a full scan for each rendered row on a scroll frame. Rendering artificial cells to account for omitted widths would make gaps into collection nodes and keyboard stops.

Layout geometry is derived, so snapshots and controlled grid state carry authored options and user choices without window-specific state. Anchoring by ID preserves the visible region when a column before it changes width or leaves the model. The same seed on the server and first client render lets measurement begin after hydration.
