---
'@ez-kit/va-store': patch
---

Require Valtio 2.3.0 or later so the package can import Valtio's history operations. Preserve class accessors in history projections so undo, redo, and the timeline use the same values.
