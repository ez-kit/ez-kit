---
'@ez-kit/data-grid-core': minor
'@ez-kit/data-grid-react': minor
'@ez-kit/data-grid-heroui': minor
'@ez-kit/qc-react': minor
---

Add independent column and row virtualization. Use `virtualization={{ column: true }}` for columns, or enable both axes in the same object. Bare `virtualization` still enables rows alone. Set `row: { dynamic: true }` to measure mounted row heights. React tables expose ID-based `table.scroll` methods.

When dragging a virtualized column with a pointer, neighboring columns move aside to preview the new order before release.

**Breaking:** Body, Row, Header, HeaderRow, Footer and FooterRow function children now render one mounted item. Replace `({ rows }) => rows.map(…)` with `({ row }) => <DataGrid.Row row={row} />` and apply the same change to cell, header and footer iteration. Move static collection children into item callbacks. Use `<DataGrid.Cell cell={cell} />` without `row`. Table function children receive `{ table }`. The grid renders creation, pinning, loading and overlay surfaces around the items. Leaf render functions still expose their content and controls.

For a custom row root, spread `useDataGridRow().rowProps` on the kit's row host and use `DataGrid.RowCells` for its cells. Custom kits forward the `Tfoot` ref to the section element so bottom-pinned rows sit above a sticky footer. Connected grids use the same composition API.

[Migration guide](https://ez-kit-docs.vercel.app/docs/data-grid/layout/composition#migrate-collection-callbacks)
