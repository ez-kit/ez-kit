# 0041. Measure mounted grid rows on demand

- Status: Accepted
- Recorded: 2026-12-14
- Related: [0040-grid-virtualization-axes](./0040-grid-virtualization-axes.md)

## Decision

Rows use fixed estimates by default. With dynamic rows enabled, measure mounted row roots and keep the largest observed height for each row and layout until relevant content or layout inputs change. The first valid measurement replaces the estimate. Update virtual positions from measurements and preserve the top visible row when heights change above it.

## Context, rationale and rejected alternatives

An estimate makes unvisited rows cheap. Measuring the entire row model would make a large dataset expensive before scrolling begins. Recomputing a row's height solely from the current column window would make a tall row collapse as its tallest cell left the viewport, shifting the vertical scroll position during horizontal movement. Keeping a measured minimum by row ID allows the row to retain its height across scrolling and sorting. Invalidating measurements for content, width and typography changes allows rows to shrink when those inputs change.
