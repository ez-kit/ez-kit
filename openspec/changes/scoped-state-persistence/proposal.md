## Why

Stores need typed persistence with explicit storage, bounded asynchronous restore and shareable URL state.

## What Changes

- Expose snapshot persistence on both binding packages.
- Give every storage its own selection, version, status and controls.
- Connect React Router once per router and use query storage in each store initializer.
- Remove the field engine, its decorators, source registry configuration and adapter subpaths.
- Ship this API as a breaking minor under ADR 0029.

## Impact

The change touches store-core lifecycle support, shared persistence, the Zustand and Valtio bindings,
and both user guides. IndexedDB support is tracked in issue #304.
