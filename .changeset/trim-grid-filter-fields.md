---
'@ez-kit/data-grid-core': minor
'@ez-kit/data-grid-react': minor
---

Remove table-level `filtering.fields` and the associated field types. Filter controls now resolve
against columns. For a field that needs the grid's filter UI, define a filterable column with
`visibility: { initialHidden: true }`. For a query-only parameter, keep its value in application
state and combine it with the column filters when fetching data. If you restore old filter state,
remove entries for deleted fields before passing it to the grid.
