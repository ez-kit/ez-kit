---
'@ez-kit/store-core': patch
'@ez-kit/store-persist': patch
'@ez-kit/zu-store': patch
'@ez-kit/va-store': patch
---

Keep route and store reads in sync across activation and navigation for bound selectors, native subscriptions and same-address cache reads. Cancel stale writes on history traversal, isolate abandoned URL seeds, preserve initial layout edits, and avoid reapplying a merge during StrictMode effect replay.
