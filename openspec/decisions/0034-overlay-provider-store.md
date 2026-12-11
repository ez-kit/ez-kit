# 0034. Overlay providers own scoped Zustand stores

- Status: Accepted
- Recorded: 2026-12-08

## Decision

Use the provider returned by `@ez-kit/zu-store.createContextStore` to own each overlay store. Keep the command hook subscription-free. The host selects ordered IDs and each entry selects its record. An application can attach a command instance from createOverlay to one mounted provider. The instance forwards commands to the same store and detaches on cleanup. Zustand holds membership, phase and data. Promise resolvers, watchdogs and focus bookkeeping belong to each store's lifecycle resources.

## Context

A scoped store lets an overlay outlive its caller and gives sibling and nested providers independent lifecycles. Reusing the existing subscription primitive preserves React's snapshot behavior for opens issued during child effects.

[Overlay React design](../changes/overlay-react/design.md)
