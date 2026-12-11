# 0038. Overlay focus and context follow host scope

- Status: Accepted
- Recorded: 2026-12-08

## Decision

Render windows below the overlay provider and capture the opener when a session begins. Restore a valid target only when focus is lost and the active modal scope permits it. Intercept managed Radix close autofocus and allow React Aria to restore natively before applying the fallback.

## Context

Host ancestry keeps theme, query and localization explicit. Resolving a focus target at restoration time supports virtualized callers and avoids moving focus into a closing stack.

[Overlay React design](../changes/overlay-react/design.md)
