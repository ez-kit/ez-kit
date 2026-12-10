# 0035. Overlay definitions link data and results

- Status: Accepted
- Recorded: 2026-12-08

## Decision

Expose a branded definition and overload `open` for React components, definitions, inline render callbacks and inline data. Direct component calls take props as their second argument and expose an unknown result value. Inline callbacks that need open options use the object form. Only sessions with explicit data expose shallow patch updates. Every open creates an independent instance. A component can pass its definition to the current-instance controls hook to infer its result type. The hook checks the definition by identity before exposing the instance resolver.

## Context

The definition preserves its data and result types at the call site. Keeping JSX factories pure lets React own form state and effects inside the returned components.

[Overlay React design](../changes/overlay-react/design.md)
