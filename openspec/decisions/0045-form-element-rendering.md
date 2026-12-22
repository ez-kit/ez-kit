# 0045. Optional HTML form rendering

- Status: Accepted
- Recorded: 2026-12-23

## Decision

`Form` accepts `renderForm?: boolean`, defaulting to true. With false, it provides the form instance and skips `FormElement`. Controlled children may receive the exact instance through a render function. `form.Submit` exposes the placement's `submitMode`. Kit buttons submit programmatically in this mode and preserve HTML ownership behavior in native mode. A standalone `FormProvider` uses native mode.

## Context and rationale

Filters and drafts need form state and validation in layouts where an HTML form would be redundant or invalid. Skipping the injected element preserves the existing DI contract. Routing the mode through React context also lets the same controlled instance be placed in different trees. Browser ownership of arbitrary native controls still follows HTML rules. The shadcn and HeroUI integration tests verify that buttons at three nesting levels each submit their own form once.
