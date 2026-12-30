# 0058. Docs authored UI uses design tokens

- Status: Accepted
- Recorded: 2026-12-30
- Related: [0013-docs-guard-tests](./0013-docs-guard-tests.md)

## Decision

Authored UI under `apps/docs/{app,components,hooks,lib}` uses color, typography, spacing, radius and elevation tokens from `apps/docs/app/{palette,theme,geometry,typography}.css`, including shadcn components. Use semantic utilities such as `bg-background`, `text-muted-foreground`, `p-4`, `rounded-lg` and `shadow-md`; scale utilities and token variables are allowed. Add a missing token to the matching shared token file; do not suppress the guard. Layout measurements, structural 1px offsets, motion and shared example snippets/packages are outside its scope. `apps/docs/scripts/check-design-tokens.mjs` runs in docs lint and lint-staged, and `apps/docs/test/design-tokens.test.ts` tests the guard.

## Context, rationale and rejected alternatives

The docs site needs a consistent visual vocabulary across its authored pages and components. Raw values and arbitrary utility values make that vocabulary drift, so missing design options belong in the shared CSS token files rather than one-off styles. The checker validates authored UI files while excluding layout-specific measurements, structural offsets, motion and shared examples, whose styling contracts differ. Unit tests cover token detection and exclusions; lint and lint-staged run the check during verification and local edits.
