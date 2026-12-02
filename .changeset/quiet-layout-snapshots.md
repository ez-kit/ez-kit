---
'@ez-kit/store-core': minor
'@ez-kit/store-persist': major
'@ez-kit/va-store': major
'@ez-kit/zu-store': major
---

Add explicit snapshot persistence for Zustand and Valtio with opt-in JSON, reactive sources,
asynchronous restore, and route-local query storage through one React Router provider. The hand-wired field plugin is now
`persistFields`. Use the migration guide to import existing scoped field records.

The built-in IndexedDB adapters are deferred pending the design review in #304.
