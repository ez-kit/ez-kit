---
'@ez-kit/store-persist': patch
---

Keep sibling queries aligned with restored route state and discard a disconnected store's queued Data Router edits. Merge pending edits with push history when any edit requests it, retain pending status while an application blocker holds navigation, and leave the store dirty when reset or redirect does not confirm the requested URL.
