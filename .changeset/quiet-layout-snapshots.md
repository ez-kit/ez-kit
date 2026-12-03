---
'@ez-kit/store-core': minor
'@ez-kit/store-persist': minor
'@ez-kit/va-store': minor
'@ez-kit/zu-store': minor
---

BREAKING: replace field-based persistence with explicit snapshot storage for Zustand and Valtio.
Use `persist` with an explicit storage adapter and `partialize` to select state. This removes
the old provider configuration, field decorators, per-field controls and legacy adapter subpaths.
React Router uses one shared provider and a query adapter declared in each store.

Snapshots support automatic restore, validation and migration, per-storage controls, reactive
sources and disjoint projections for multiple storages. Cache lifetimes use committed ownership,
structural identities and reverse cleanup. Existing per-field records stay in their storage.
IndexedDB is deferred to #304.

This breaking minor is a one-time exception. Published caret ranges can admit this release.
The store packages version independently and their dependency floors move with this release.
