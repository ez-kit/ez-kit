---
'@ez-kit/data-grid-core': minor
'@ez-kit/qc-react': minor
---

Reset pagination to the first page when the grid applies sorting, column filters or global search, including manual paging. The reset shares one state update with the new criteria. Set `pagination.autoResetPageIndex` to `false` to keep the current page. Connected grids respect explicit page changes during controlled navigation.
