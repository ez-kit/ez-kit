# Scoped overlays for React

Status: specification only. Recorded 2026-12-08. Implementation is explicitly not authorized by this change.

## Why

Applications repeat selected-item state, result handling, animation cleanup and focus restoration when opening a dialog or sheet from many places. A shared overlay avoids mounting a dialog controller in every row. The original 500-row development experiment motivates this composition; it is not a production benchmark or a performance guarantee.

Local state plus one shared dialog remains the preferred simple solution. The data grid already mounts shared editing, creating and confirmation windows; this proposal does not migrate those windows.

## What Changes

Specify an optional `@ez-kit/overlay-react` package based on `@ez-kit/zu-store`, with provider-owned instances, typed definitions and inline render callbacks, updateable data, result promises and a separate removal promise.

Specify shadcn/Radix and HeroUI integration contracts for modal and sheet/drawer shells. Adapters hide visibility, close, exit and focus wiring. Form submission remains application behavior.

## Capabilities

### New Capabilities

- `overlay-react`: scoped modal/sheet lifecycle, typed opening and updates, result completion, adapter exit and focus contracts.

### Modified Capabilities

None.

## Scope

Included: OverlayProvider, useOverlay, defineOverlay, useOverlayControls, three open forms, update, close, closeAll, resolve, result, closed, shadcn and HeroUI adapters.

Excluded: popover/tooltip/menu management, parentId or implicit parent-child ownership, singleton/global commands, registry by string, queues, replacement/deduplication, reopen, keep-alive, persistence, history, public destroy/remove, openAsync, data-grid migration and mandatory adoption for existing dialogs.

## Impact

Future headless package: `packages/overlay/react`, docs route `/docs/overlay-react`. No overlay-core before another framework adapter actually shares code. UI-specific code remains separate and cannot enter the headless root dependency graph.

This specification changes only OpenSpec documents. It creates no package, dependency, generated file, registry item, Changeset, or accepted implementation claim.

See [design](design.md), [requirements](specs/overlay-react/spec.md) and [future tasks](tasks.md).
