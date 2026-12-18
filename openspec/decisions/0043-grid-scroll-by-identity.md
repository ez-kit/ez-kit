# 0043. Scroll the React grid by model identity

- Status: Accepted
- Recorded: 2026-12-14
- Related: [0040-grid-virtualization-axes](./0040-grid-virtualization-axes.md)

## Decision

React tables expose stable `scroll.toRow`, `scroll.toColumn` and `scroll.toCell` commands. Resolve IDs in the current visible model before scrolling either axis. Use the unobscured region of the declared scrollport, respect pinned axes and keep focus and model state unchanged. Keyboard navigation uses the same logical coordinates and explicitly focuses its destination.

## Context, rationale and rejected alternatives

DOM queries alone cannot reveal an item that has not mounted. A visible index is also unstable as filtering, paging or pinning changes. Model IDs express the intended target with either virtual axis enabled and in ordinary grids. The scroll host can estimate a distant position and correct it after measurement. Old corrections must yield to newer commands, manual scrolling and disposal. Keeping the React scroll controller outside the headless core avoids adding browser references to the model.
