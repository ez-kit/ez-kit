# Verification guide

## Commands from repository root

Use the current repository pins. At planning time .nvmrc specifies 22.23.4 and packageManager specifies pnpm 10.34.9. Compare installed versions before running. Inspect the checkout before switching branches. A fetch that only populates FETCH_HEAD needs the explicit tracking ref below.

```sh
git status --short --branch
git fetch origin develop:refs/remotes/origin/develop
git rev-parse HEAD origin/develop
git merge-base HEAD origin/develop
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @ez-kit/docs exec playwright install chromium
```

Use CI's --with-deps chromium on a provisionable Linux runner if system libraries are missing. Keep lockfile resolution frozen for setup. Do not upgrade unrelated packages. Verify the package names and script definitions against the checkout if the base changed.

### Intermediate checks

Run a regression test against the old behavior first and verify it fails for the expected reason. Then run its focused suite, neighbors, and the affected gate before marking a checkpoint. Select the corresponding commands below and add new files to the filters. An empty selection never counts. Rebuild stale dependencies before interpreting missing exports.

```sh
pnpm --filter @ez-kit/data-grid-core test
pnpm --filter @ez-kit/data-grid-react exec vitest run row-cell-slots composition-context compound-slots reactive-boundaries static-composition-reactivity host-rerender-isolation
pnpm --filter @ez-kit/data-grid-react exec vitest run virtualized-fallbacks virtualized-row-drag virtual-window-pads aria-state keyboard-navigation
pnpm --filter @ez-kit/data-grid-react exec vitest run cell-edit-mode row-edit-mode column-drag row-drag
pnpm --filter @ez-kit/data-grid-react run test:react18
pnpm --filter @ez-kit/docs exec vitest run docs-option-names e2e-slots registry-payload tree-shaking
pnpm verify:affected
```

The affected filter uses HEAD. Inspect the package list in the output. If changes are already committed or limited to documentation, explicitly run relevant package scripts. Run React 18 on ref and lifecycle changes. Run docs guards after rebuilding packages and registry. Do not run competing Next builds against one .next directory.

For real geometry use Playwright, never zero-sized jsdom rectangles. Use shared fixtures in apps/docs/e2e and existing Browser paths. Rebuild production docs after source changes. The CI flag starts the production server. Pick an unused PW_PORT if 3000 is occupied.

```sh
pnpm --filter @ez-kit/docs build
CI=1 pnpm --filter @ez-kit/docs exec playwright test packages/data-grid/virtualization --project=shadcn --project=heroui --grep-invert @smoke --retries=0
CI=1 pnpm --filter @ez-kit/docs exec playwright test 'packages/data-grid/(columns|ordering|pinning|editing|a11y|fallbacks|pagination|filtering)' --project=shadcn --project=heroui --grep-invert @smoke --retries=0
```

Run focused specs during development. For failures rerun the failing project and spec with --trace on. Inspect screenshots, exceptions and computed boxes. Wait for mounted IDs, settled measurements or explicit events. Avoid sleeps, blind snapshot replacement and increased tolerances to mask regressions. For timeout-only failures run the isolated test and then repeat the containing suite. Preserve first-run evidence.

## Reproducible fixtures

Use stable IDs r0…r9999 and c0…c999 with a sentinel string derived from both IDs. Generate values lazily. Disable pagination in large fixtures. Fix dimensions, device scale, locale, font readiness and browser version. Include a small ordinary twin with the same definitions for comparing geometry. Use [existing row tests](../../../apps/docs/e2e/packages/data-grid/virtualization/virtualization.spec.ts) as the fixture pattern. Run shared browser cases under both projects. Exercise LTR and RTL for geometry, focus and drag. Check data IDs, rectangles and accessible roles together. Fail on uncaught page errors, hydration mismatches, invalid nesting or collection errors.

### C — Composition

- C1. Render each collection with defaults and then item callbacks. Compare ordered IDs, accessible cells, leaf wrappers, editor and system controls. Reuse JSX across column replacement, setData, sort, filter, selection, grouping and pinning. Assert new values without unrelated host renders triggering cells.
- C2. In a component returned by Body use useDataGridRow().rowProps on the supported host. Verify one DOM root per ID, forwarded ref cleanup, click and key handlers once, ARIA, selection, top/bottom pinning, scrolling, drag and measurement. Test a normal row beside it. Ensure no nested tr or div directly inside tbody.
- C3. Exercise loading → empty → loaded → filtered-empty → refetch → loaded, creation, expansion, footer totals and infinite loading with composed Body. Verify no duplicate loader, lost pinned band, hidden fallback or collection-wide callback. Type-check a consumer of each exported bundle and the query wrapper.

### G — Modes and geometry

| Input                             | Row window | Column window | Required observation                                                      |
| --------------------------------- | ---------- | ------------- | ------------------------------------------------------------------------- |
| omitted, false, {}, enabled false | off        | off           | Normal layout even with stale nested defaults under the master off switch |
| true or row true                  | on         | off           | Existing estimate 50 and overscan 5 unless configured                     |
| column true only                  | off        | on            | Column overscan 3, no forced vertical shell                               |
| both true                         | on         | on            | Independent bounds and one actual scrollport                              |
| row disabled, column overscan 0   | off        | on            | No extra center tracks beyond the intersecting range                      |
| column disabled, row enabled      | on         | off           | All visible leaf columns remain present                                   |

- G1. Toggle each case at runtime with defaults and nested enabled flags. Assert listener cleanup, scroll host identity where appropriate, no duplicate observers and preservation of unaffected settings.
- G2. Use 20 center columns of 100 px, pinned start 80 px and end 60 px, measured client width 540 px, no gaps. Full width is 2140 px and maximum logical offset 1600 px. At 400 px the visible center indices are 4–7, with overscan 3 mount 1–10 plus both pins. At 401 px indices 4–8 intersect. At 1600 px the final column must be visible. Mirror logical positions in RTL. Test fractional offsets separately.
- G3. Generate deterministic mixed widths and compare to a simple linear interval scan. Assert unique ordered IDs, pins present once, gap sum plus mounted widths equals total, monotonically increasing offsets, no negatives or NaN. Include empty, all hidden, all pinned and pins consuming the viewport.
- G4. Compare corresponding header, data, creation and footer edges to the ordinary twin within one CSS pixel after settling. Check pinned shadows, grouped headers crossing boundaries, capped minmax tracks, min-only, fixed, flexible and system columns. Resize container through the fit threshold in both directions. No cumulative drift at the last column.
- G5. Place c40 partially under the start pin. Hide, resize, reorder and pin columns before c40, then replace definitions. Its visible edge stays within one pixel where bounds permit. Remove c40 and verify the documented fallback. Test controlled sizing and both onEnd and onChange. No neighbor jumps on first drag.
- G6. Scroll rapidly to end, start and middle diagonally. Compare cell text to IDs after each settle. No missing middle, stuck pin, stale value, displaced overlay, phantom focus stop or extra fetch from horizontal movement. Include a system-only pinned start and a range omitting the first data column in HeroUI.
- G7. Compare a no-overflow grid, the same grid after narrowing and a hidden container made visible. Confirm no growing listener count after ten mode toggles. Check pinned rows and footer across both axes.
- S1. Render without window or ResizeObserver, compare initial IDs to hydration, capture recoverable errors and then reveal the measured container. Assert bounded seed including pins, deterministic keys, correct final range and no warnings.

### H — Heights

- H1. Use controlled content with measured border-box heights. Estimate 44 → first observation 40 → reveal 96 → hide tall cell → scroll row out and back. Expect 40, 96, 96, 96. Replace long content and remeasure 40. Confirm fixed mode still uses the configured estimate.
- H2. Grow a row just above the viewport. The top visible ID and offset remain stable within one pixel after settlement. Sort, pin and unpin. Height follows identity. Resize, hide, change density, load fonts and remove data. Confirm stale maxima clear and removed IDs are pruned.
- H3. Count live observer targets across 10,000 rows, repeated scrolls and disposal. Only mounted rows are observed. Confirm loader and expanded panel remain reachable and no observer loop warnings occur.

### N — Scroll, navigation and accessibility

- N1. For each axis mode use appropriately sized fixtures. Call each method at first, middle and last targets. Verify auto leaves fully visible targets still, start/center/end align against the free region within one pixel where possible, sticky insets are respected and pinned axes stay put. Check default instant, smooth completion and dynamic correction.
- N2. Exercise missing, hidden, collapsed, filtered and off-page targets. Verify no partial axis movement, page switch, selection, focus change, network request or thrown error. Interrupt a distant jump by wheel input, another jump and unmount. Confirm the newest intent wins.
- N3. Cross both window boundaries via arrows, Home and End using existing key semantics, then reverse direction. Include RTL and pinned transitions. Ensure the correct cell receives focus once. Editor keys and Alt+Arrow keep their existing meanings. No scroll bounce on passive remount.
- N4. Inspect the accessibility tree and actual DOM. In G2 with start pin first, center index 4 has aria-colindex 6 and the last pinned column has 22 of 22. Check after hiding and moving columns, including row counts and header offsets. Verify no fake accessible gaps and no duplicate IDs.

### I — Input sessions

- I1. Begin cell edit, enter a valid change, scroll it out horizontally, vertically and diagonally, assert the input is absent, then return. Repeat for row editing and creating. Compare values, errors and logical address. No commit, cancel, autofocus or draft application on eviction.
- I2. Exercise partial numbers where supported, controlled custom editors, pending validation, IME composition and separate grids with equal field IDs. Cancel then reopen, change row while a promise is pending and verify no stale state leaks. Document the limit for private local component state.
- I3. Enter commits once, Escape cancels once, true outside interaction commits once even with pointerdown followed by focusin. Exercise a portalled control and direct scrollbar drag. Re-enter after eviction. Verify no document handler remains after teardown.
- I4. Type into a debounced header filter and evict it before the timer fires. Verify one eventual write, immediate draft behavior in draft mode and no stale write after reset. Check overlay closure and no flash replay on newly mounted cells.

### D — Drag interactions

- D1. Drag a center column through several windows in either direction. Verify edge autoscroll, retained source, destination in full order, exact final ID sequence and announcements. Repeat with Escape, cancelled drop, pinned barriers, keyboard moves and column-panel reorder.
- D2. Drag a tall row through a virtual range while horizontally scrolled. Verify source height, offsets, projected order and final drop. Repeat with pins, cancellation and repeated drags. No detached source, phantom spacers or residual listeners.

### P — Performance

- P1. Use production builds with identical instrumentation. Run 20 × 1000 with columns, 10000 × 20 with rows, 10000 × 1000 and 100000 × 100 with both. For the base use ordinary rendering for the small row count and row virtualization for tall fixtures. Never mount ten million cells just to obtain a comparison. Add a small disabled-mode control. Record unsupported base operations as unavailable.
- P2. Warm up once, collect five comparable runs per fixture and kit. Use a fixed scroll trace along each available axis and back. Report median mount time to first stable visible sentinel, p95 frame interval, peak DOM cells, renderer calls, heap where supported and model construction counts separately. Keep profiling overhead identical. If a repeatable slowdown exceeds run-to-run noise, isolate, fix or document the measured trade-off. Avoid fabricated timing thresholds.
- P3. For plain data rows the upper bound per row is start pins + end pins + intersecting center columns + twice overscan, capped by visible columns, plus any explicitly held out-of-range item counted once. Apply the corresponding row bound including pinned bands. Count group and fallback elements separately. At constant dimensions increase total columns tenfold. Mounted cells stay bounded. Within an unchanged range ordinary scroll causes zero additional data renderer calls after settling. Pure vertical movement does not rebuild column geometry. Report residual model cost even if DOM bounds pass.

## Final local gate

Run from the root with a clean production build of the final code. Run sequentially. The root ci script does not include React 18 or Playwright. Confirm each project executes tests. Preserve reports before the next invocation overwrites them.

```sh
git diff --check
OPENSPEC_TELEMETRY=0 npx --yes @fission-ai/openspec@2.4.1 validate data-grid-column-virtualization --strict
pnpm run ci
pnpm test:react18
CI=1 pnpm --filter @ez-kit/docs exec playwright test --project=docs --grep-invert @smoke
CI=1 pnpm --filter @ez-kit/docs exec playwright test --project=shadcn --grep-invert @smoke
CI=1 pnpm --filter @ez-kit/docs exec playwright test --project=heroui --grep-invert @smoke
```

If Next type generation left stale build output, rerun the docs production build before Playwright. Check formatting of changed files only, review staged changes with `git diff --cached --check` and inspect hooks for edits. Never silence assertions, relax size budgets or disable required checks to obtain a pass.

## Evidence for the PR

Follow [.github/pull_request_template.md](../../../.github/pull_request_template.md). Write in English and include only verified issue links. Suggested title is `feat(data-grid)!: virtualize columns and render collections per item`.

- Summary and changes include the explicit switch, backward-compatible shorthand and breaking migration examples. Link migration guidance and list controlled editor and supported custom host limits.
- Test plan includes tested revision, counts by project, React 18, focused regressions, retries, actual failures and fixes. Include compact before/after metrics with units and fixture conditions. Attach useful screenshots without local-only links or private logs.
- Confirm the pushed head matches the reviewed tree. Check verify, docs, shadcn, heroui and e2e gate plus any other required checks on that exact head. Watch through completion. Inspect unexpected skips. Recheck after each push. Human approval and merging remain with maintainers.
- If a service is unavailable, state which checks remain unverified and preserve runnable commands. Do not mark the result ready while a required check is failed or unknown.
