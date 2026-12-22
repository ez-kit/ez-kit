# 0035. Overlay views link props and results

- Status: Superseded by [0044](./0044-current-overlay-props.md)
- Recorded: 2026-12-08

## Decision

Render one React view for every `open(View, props?, options?)` call. Supply `{ props, close, resolve }` to named and inline views. The view contract links the resolver value to the session result. Default to empty props and a void result. Require initial props when their type has required fields. All handles expose shallow props updates. Each open creates an independent instance.

## Context

React owns hooks and state in the view. A single opening contract makes the presence of initial props independent of how React renders the view.

[Overlay React design](../changes/overlay-react/design.md)
