# 0037. UI adapters own overlay presence

- Status: Accepted
- Recorded: 2026-12-08

## Decision

Keep the overlay root free of UI kit dependencies. Export ready-to-use HeroUI and shadcn modal wrappers and lifecycle hooks from explicit subpaths and declare their UI kits as optional peers. Wrappers attach refs and manage visibility. Applications supply their own dialog content. The hooks combine app-owned refs and open-change handlers with the lifecycle wiring, observe backdrop and content, and complete exit when both are gone.

## Context

Radix and React Aria own accessibility, scroll locking and exit retention. The adapters connect those primitives to the manager while allowing their layout and styles to differ.

[Overlay React design](../changes/overlay-react/design.md)
