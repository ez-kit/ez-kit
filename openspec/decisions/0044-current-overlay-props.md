# 0044. Overlay components receive flat props and current instance controls

- Status: Accepted
- Recorded: 2026-12-22
- Related: [0035](./0035-typed-overlay-open.md)

## Decision

Render each named or inline component with its application props and one injected `overlay` prop. `OverlayProps<Props, Result>` links the required inputs and inferred result to `open(Component, props?, options?)`. Descendants read the same object with `useCurrentOverlay<Props, Result>()`. Its `update` uses the session handle's shallow patch operation.

## Context

Components can destructure ordinary React props, including application fields named `close` and `resolve`. Grouping commands reserves only `overlay` for the manager. Keeping the controls in the component signature preserves result inference at the call site. A descendant hook alone cannot communicate its result type to the caller. The type and lifecycle tests cover collisions, inference and independent updates across simultaneous sessions.
