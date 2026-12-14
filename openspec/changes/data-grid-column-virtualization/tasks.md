# Implementation checklist

Start with [the delivery brief](START-HERE.md). Use the commands and named cases in [validation.md](validation.md). All paths below are relative to the repository root or to these directories.

- Core = `packages/data-grid/core/src`
- React = `packages/data-grid/react/react/src`
- Grid = React `data-grid/`
- Examples = `apps/docs/shared/data-grid/examples`
- Browser = `apps/docs/e2e/packages/data-grid`

Each checkpoint includes the focused tests, the affected-package gate and the recorded result. Keep implementation boxes empty until executed.

## 1. Establish the baseline and prove kit compatibility

- [x] 1.1 Run setup from validation. Read relevant ADRs before editing. Inspect the installed Table v9 and Virtual APIs, project CSS, optional feature boundaries, release rules and current git diff. Record branch drift and tool versions.
- [x] 1.2 Search public exports, bundle declarations, wrapper packages including qc-react, JSX, render arguments, context readers, story/example source, Markdown, docs tests and browser locators. Inventory uses of rows, cells, headers, groups, content, row props, dragHandle and callbacks. Classify each as item, structural shell, leaf renderer or model API. Avoid a global rename of model collections.
- [x] 1.3 Run the existing row virtualization, editing, host isolation and drag tests on the base. Capture current behavior for loading, selection, pinned rows and controlled sizing. Record independent base failures with exact repros.
- [x] 1.4 Build a reusable deterministic browser fixture and production benchmark per validation. Run baseline before changing runtime code. Use the same data generator, container and viewport in follow-up runs. Separate any fixture-only patch from product changes in the log.
- [x] 1.5 Inspect HeroUI `src/blocks/core/table-adapters.tsx`, especially Thead, Tr, Th, Td and useRowHeaderId. Prototype a moving center range where the original first data column disappears. Check registration, matching leaf/cell counts and accessible row names. Test native shadcn nesting separately.
- [x] 1.6 Checkpoint A — demonstrate a valid custom host and composed ref in each kit. If raw tr cannot register with React Aria, reuse the existing kit Tr and compatible cells. Keep the hook public. No extra wrapper DOM. Record the supported example and actual baseline. Repeat after phase 2.

## 2. Change composition once for both axes

- [x] 2.1 Write failing contract tests for Body({ row }), Row({ cell }), Header({ headerGroup }), HeaderRow({ header }), Footer({ footerGroup }) and FooterRow({ header }). Keep explicit row on Row and cell on Cell. Remove required and optional row from Cell public props. Read cell.row internally.
- [x] 2.2 Audit Table's structural children and function form. Retain structural JSX and the table handle. Remove collection arrays from shell callbacks. Keep leaf Cell, HeaderCell and FooterCell content wrappers with the default editing, system and formatting behavior. Remove collection-level content getters and manual collection mapping from public composition hooks. Preserve unrelated slot arguments.
- [x] 2.3 In body.tsx and virtual-body.tsx route center, pinned and held rows through one keyed row scope above user output. Make item renderers substitute only their item. Preserve loading, empty, no-results, refetch, expanded panels, creation, pinned bands and infinite loader ownership. Remove the custom-body virtualization bypass and its obsolete warning.
- [x] 2.4 Move row machinery from row.tsx into the shared scope behind useDataGridRow(). Expose row and rowProps. Compose consumer props with existing refs, measurement, navigation, selection, depth, ARIA, pinning and drag state. Ensure one ref attachment per live root. Preserve standalone Row support and the diagnostic outside a valid scope. Test StrictMode attach/detach and consumer event cancellation.
- [x] 2.5 Render the component returned by the item callback beneath the provider. Hooks belong inside that component. Use stable row, group, header and cell IDs. Test moving items with local state. Keep item subscriptions correct when a parent retains JSX or the model is replaced via setData. Preserve selector comparisons and host isolation without React.memo.
- [x] 2.6 Migrate create-data-grid.tsx, type exports, tests, kit and query wrappers, examples and MDX in the same step. Add positive inference tests and negative type tests for obsolete arrays, collection content and Cell row. Preserve unrelated imperative model APIs. Search for old syntax again.
- [x] 2.7 Checkpoint B — run composition tests and cases C1–C3. Verify both render paths share keys, fallbacks and per-item behavior. Repeat A with a user component calling the hook. Check browser console and React 18.

## 3. Separate axes and derive geometry

- [x] 3.1 In Core types.ts and public exports add ColumnVirtualizationConfig with FeatureToggle and overscan. Add row.dynamic. Preserve create-table-options.ts pass-through including bare true. Normalize each axis in React use-data-grid.ts, resolved-options.ts and defaults.ts. Verify provider updates on configuration replacement.
- [x] 3.2 Audit every truthiness check on virtualization, including table.tsx row selection, virtual-context, height attributes, scroll refs, Body, sticky bands, ARIA and infinite paging. Row-only logic depends on the row axis. Column-only mode works with the existing normal scroll host and unconstrained height.
- [x] 3.3 Derive reusable track metadata from utils/column-size-vars.ts and visual-column-order.ts. Keep fixed, resized, pinned, system, disabled resize, min, max and flexible rules consistent with CSS. Cache ordered IDs, index lookup, prefix offsets and pinned sums per layout change. Keep geometry out of persisted table state.
- [x] 3.4 Implement a pure logical-range calculation or equivalent Virtual adapter. Normalize RTL once, clamp overscroll, subtract pinned extents, use half-open interval intersection, add center-only overscan and clamp. Preserve full logical indices. Avoid rebuilding prefix sums on scroll. Test offsets against an independent linear reference using seeded widths.
- [x] 3.5 Checkpoint C — run G1–G3 and configuration truth table. Assert track sums and order for zero width, no data columns, all pinned, one oversized column, fractional widths and exact boundaries. Confirm no horizontal listeners or work in disabled mode beyond existing grid plumbing.

## 4. Integrate the horizontal window and resizing

- [x] 4.1 Bind one horizontal range to the actual scrollElementRef. Rebind and detach on shell changes. Store stable IDs and range boundaries in a narrow subscription. Deliver the same range to all consumers in one render. Skip publication when visible membership and layout stay unchanged.
- [x] 4.2 Render start, selected center and end tracks with full logical width, including any disjoint held source. Prefer structural track placement that avoids registering fake cells in React Aria. Keep separators out of navigation and ARIA. Retain --dg-table-min-width and the full adaptive template on fit. Never measure absent headers as zero.
- [x] 4.3 Apply the window to leaf and grouped headers, body, pinned rows, selection/actions, creating row, footer and loading skeletons. Map group boundaries through visible descendants including placeholders and pin splits. Keep full-width fallback rows, loader, overlay and expanded panels spanning the rendered structure. Preserve logical group names. Do not introduce model-level cell merging.
- [x] 4.4 Update both kit adapters where needed. Choose a mounted eligible row header in HeroUI with an accessible fallback for system-only ranges. Respect its existing grouped header and footer collection constraints. Verify matching column and cell registration during fast changes. Keep structural rules scoped and kit visuals in kit files.
- [x] 4.5 Audit freeze-rendered-widths.ts and pin-shadow-overlay.tsx. Freeze all required widths from measured tracks or known overflow geometry. Test controlled updates after a render. Preserve both resize modes and correct sticky offsets. Reconcile browser rounding at fit threshold without oscillation.
- [x] 4.6 Capture first visible unpinned ID and intra-column displacement before layout changes. Resolve by ID, then closest surviving old neighbor, clamp within the new width and scroll bounds. Handle replacements, hide/show, order, pin/unpin, fitting and container resizing. Avoid fighting deliberate user scroll.
- [x] 4.7 Seed a bounded, deterministic center range plus pinned columns before measurement. Use identical markup for server and first client render. Handle hidden-to-visible hosts, element replacement, StrictMode cleanup and delayed fonts.
- [x] 4.8 Checkpoint D — run G4–G7 and S1 in Chromium for both kits. Compare actual bounds and scroll extent with the ordinary reference. Reject blank windows, phantom columns, hydration warnings and stale ranges after toggles.

## 5. Measure dynamic rows

- [x] 5.1 Keep estimateSize and fixed heights unchanged by default. In dynamic mode let the row grow naturally. Observe mounted row roots only. Use consistent border-box units and initial measurement after layout. Ignore detached, hidden and stale observations and avoid resize feedback loops.
- [x] 5.2 Keep observed maxima by row ID and layout generation. The first valid measurement may be smaller than the estimate. Update the DOM minimum and virtualizer via resizeItem together. Resolve current index at update time, including sort and pin changes. Avoid dual measurement owners.
- [x] 5.3 Clear affected minima before measuring smaller content. Invalidate on data changes, width, visibility, definition, density or font changes. Keep heights across scroll and sort. Prune removed IDs. Account for row expansion and temporary editor growth. Cancel callbacks and observers on teardown.
- [x] 5.4 Preserve the top visible row and displacement when preceding heights change. Reconcile pinned offsets, loader padding and utils/virtual-window-pads.ts. Audit virtual-body.tsx drag projection that assumes uniform heights. Prevent duplicate adjustment from browser anchoring and virtualizer compensation.
- [x] 5.5 Checkpoint E — run H1–H3. Inspect observer count after repeated diagonal scrolling and unmount. Confirm no measurement pass over all 10,000 rows and no new dynamic observers in fixed mode.

## 6. Programmatic scrolling, keyboard and accessibility

- [x] 6.1 Expose stable table.scroll on React-created and prepared tables, including supplied-table and connected flows. Type-test the three commands and options in design.md. Attach the current scrollport through lifecycle registration. Test calls before mount and after disposal as safe no-ops. Avoid DOM dependencies in headless core.
- [x] 6.2 Resolve both target IDs against the rendered logical model before moving either axis. Respect filtered, sorted, paged, collapsed and pinned positions. Calculate the unobscured region using sticky header, footer and bands. Handle oversized targets, alignment clamping and RTL. Support unwindowed DOM and virtual offsets.
- [x] 6.3 For uncertain positions, seek by estimate then correct using the measured result. Bound retries, stop after convergence, cancel on later command, manual scroll intent, model replacement or unmount. Use instant fallback when smooth cannot converge. Do not fetch a page to find a target.
- [x] 6.4 In keyboard-navigation/dom.ts and use-keyboard-navigation.ts replace window-local addresses with logical coordinates. Preserve existing key semantics, editable descendants and Alt+Arrow drag ownership. Reveal then focus only for explicit navigation. Ensure one valid tab stop when a focused item leaves.
- [x] 6.5 Update aria-state.ts and row and cell attributes. Use full visible logical counts and one-based visual indices, including system and pinned columns. Hidden columns do not count. Preserve existing row counts, groups, sort, selection and expanded semantics. Check the actual accessibility tree in both kits.
- [x] 6.6 Checkpoint F — run N1–N4. Verify programmatic scroll alone never steals focus and keyboard intent reaches a distant target. Reject repeated jumps after settling.

## 7. Preserve editing, filtering and drag interactions

- [x] 7.1 Move cell-mode document listeners from EditingCell to a stable per-grid edit session. Keep Enter, Escape, outside click, focus leave, portal exemptions and validation behavior. Distinguish eviction, scrollbar interaction and internal focus transfer from deliberate exit. Deduplicate pointerdown plus focusin.
- [x] 7.2 Restore controlled editors from editing.values and errors. Keep creating state independent. Audit both kits for intermediate raw input lost during parsing. Retain required raw text outside the component by grid, session and field. Clear on commit, cancel, replacement or disposal. Reject stale async validation and avoid applying table draft on scroll.
- [x] 7.3 Preserve logical focus without auto-focusing a remount. Protect active IME input until compositionend. Close overlays on anchor loss without focus bounce. Verify pending filter debounce survives eviction and explicit reset still invalidates it. Retain existing flash semantics for offscreen updates.
- [x] 7.4 Checkpoint G — run I1–I4 including a two-grid case. Prove actual editor DOM absence during scrolling. Compare write, validation and commit counts and restored values after remount.
- [x] 7.5 Resolve column drag against full visual order and row drag against current projection. Keep the active source registered across autoscroll, with only bounded additional tracks or rows. Update destination lookup, displacement, keyboard reorder and announcements. Preserve optional adapter import boundaries.
- [x] 7.6 Checkpoint H — run D1–D2. Verify cancel, drop outside, pointer release, RTL, held source, pinned edges and a dynamic row drag. Recheck ordinary column-panel drag, ordering and nonvirtual tables.

## 8. Profile, document and review

- [x] 8.1 Run P1–P3 on the same fixtures as A. Investigate table-model allocations separately from rendered cells. Inspect getVisibleCells(), header creation and creating-row item subscriptions. Eliminate avoidable per-frame full-list work. Quantify any remaining upstream cost.
- [x] 8.2 Update Examples components, manifest.json and registry.ts. Include narrow, wide, dynamic, composed, custom-root and scroll examples shared by both kits. Migrate virtualization, composition, accessibility, editing and resizing MDX. Include a before/after table for each removed callback field and Cell prop, hooks, focus, SSR, controlled inputs and limits.
- [x] 8.3 Update docs option mappings, example contracts, registry tests and partial-import checks. Record durable decisions per openspec/decisions/README.md and link their rules from AGENTS.md. Add a changeset for affected released packages with explicit breaking migration text. Inspect current versions and release conventions. Exclude private shadcn from changesets.
- [x] 8.4 Review baseline-to-current diff including untracked files. Independently search for missed consumers, leaked listeners, stale measurements, event races, quadratic paths, accidental imports and disabled test coverage. Classify findings by impact, add a reproducer for defects, fix and re-run affected checkpoints. Remove temporary diagnostics.
- [ ] 8.5 Checkpoint I — run the complete local release gate in validation.md. Record outcomes, retries and remaining limitations. Confirm no stale claims in MDX, examples, changeset or validation report.

## 9. Deliver one PR

- [ ] 9.1 Refresh origin/develop, check for conflicts and upstream changes touching the same contracts. Reconcile without losing unrelated work. If the tested tree changes, repeat affected checks and the final gate. Review staged diff and whitespace, include intended new files, exclude generated output. Use Conventional Commits and normal hooks.
- [ ] 9.2 Push only the feature branch. Find an existing PR for this exact head/base before creating one. Use the repository template and the evidence checklist in validation.md. Open or update a single non-draft PR targeting develop. Verify head SHA and destination by reading it back.
- [ ] 9.3 Monitor checks through completion on the latest head. Inspect failed logs and Playwright traces, reproduce, fix, reverify and push to the same PR. Check unresolved review findings. Preserve required checks and branch protections. Never merge. Report the URL and evidence after the latest run completes.
