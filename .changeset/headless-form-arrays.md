---
'@ez-kit/form-react': minor
'@ez-kit/form-heroui': minor
'@ez-kit/form-shadcn': minor
---

Breaking change: build repeatable JSX fields with `form.Array` and render the list's layout and controls in its render prop. Existing `SchemaForm` array nodes use the same primitive and render their configured controls with buttons from the bundled UI kit.
