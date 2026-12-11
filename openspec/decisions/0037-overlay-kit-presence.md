# 0037. UI adapters own overlay presence

- Status: Accepted
- Recorded: 2026-12-08

## Decision

Keep the overlay root free of UI kit dependencies. Export HeroUI wrappers and shared lifecycle hooks from explicit package subpaths, with HeroUI as an optional peer. The shadcn registry item copies editable wrappers and a stylesheet into applications and installs its Radix, Vaul and overlay runtime dependencies. Wrappers attach refs and manage visibility. Applications supply their own dialog content. The hooks combine app-owned refs and open-change handlers with the lifecycle wiring, observe backdrop and content, and complete exit when both are gone.

## Context

Radix and React Aria own accessibility, scroll locking and exit retention. The adapters connect those primitives to the manager while allowing their layout and styles to differ.

[Overlay React design](../changes/overlay-react/design.md)
