# Implementation tasks

Status: implemented on the feature branch. The remaining items track release and verification work.

## 1. Validate design and packaging

- [x] Verify supported shadcn/Radix, HeroUI, React Aria and React versions from the implementation checkout.
- [x] Confirm modal/sheet primitives, native presence, refs and focus restoration ordering in a small browser fixture.
- [x] Ship kit adapters as separate imports from @ez-kit/overlay-react with optional kit peers.
- [x] Finalize the internal adapter exit-policy/focus bridge and runtime branding while preserving the public API in design.md.
- [x] Re-read applicable AGENTS.md files and relevant ADRs before editing packages/docs.

## 2. Implement headless lifecycle only after authorization

- [x] Scaffold @ez-kit/overlay-react with pnpm pkg:new and existing package conventions.
- [x] Implement createContextStore-based instance ownership, stable commands and per-record selectors.
- [x] Implement defineOverlay and all three open overloads with props/result inference.
- [x] Implement update, close, closeAll, exactly-once result, committed-removal closed and resource disposal.
- [x] Handle early opens/closes, render errors, Strict Mode replay, genuine provider disposal and SSR.
- [x] Expose the narrow current-instance lifecycle hook for kit adapters, without raw state mutation.

## 3. Implement separate kit integrations only after authorization

- [x] Add a shadcn lifecycle hook and compose the modal and sheet in the docs app.
- [x] Add HeroUI modal and drawer lifecycle hooks and compose the native parts in the docs app.
- [x] Track all presence parts; support reduced motion, cancelled animations and bounded fallback.
- [x] Integrate Radix autofocus interception and HeroUI native restoration/fallback without competing focus calls.
- [x] Coordinate focus for independent stacked windows, closeAll and provider teardown.
- [x] Add one shared edit-window example for both kits, reusable and inline confirmation, and inline component prop updates.

## 4. Component and type verification

- [x] Type-test required props, inference of result, wrong resolve values, invalid update fields, all overloads and callback-session lack of update.
- [x] Test shallow functional updates and preservation of component state/key.
- [x] Test command reentrancy, duplicate completion, stale callbacks, close-before-mount and updates-after-close.
- [x] Test all result reasons and preserve resolved outcomes during provider disposal.
- [x] Test provider isolation, caller virtualization/unmount and correct host-context inheritance.
- [x] Test stable command identity and no list/unrelated-entry rerenders caused by overlay state writes.
- [x] Test Strict Mode cleanup/replay, render-error propagation, disposal and no retained resources.
- [x] Test server rendering, hydration and React 18/19 headless compatibility using the repo harness.

## 5. Browser verification

- [x] Run modal and sheet cases in both kit fixtures.
- [ ] Test actual exit timing, unequal backdrop/content durations, reduced motion and forced fallback.
- [x] Test keyboard initial focus, Tab/Shift+Tab, Escape, outside click, close buttons and programmatic close.
- [ ] Test removed/recreated virtualized opener, disabled/hidden/inert targets and provider fallback.
- [ ] Test stacked windows, opening while another exits, closeAll and provider teardown without focus stealing.
- [ ] Test HeroUI native focus ordering in supported browsers, including WebKit if timing depends on frames.
- [ ] Verify ARIA names/descriptions, focus trapping, scroll lock and portal behavior.
- [ ] Measure production list mounting only if making performance claims; report methodology rather than a universal speedup.

## 6. Documentation and release verification

- [x] Add package README and docs examples, document when local state is simpler.
- [ ] Add docs/type guards where required by repository conventions.
- [x] Validate tree-shaking and set measured size budgets with dependency exclusions.
- [x] Add the headless package to the root React 18 test selection; keep adapter peer matrices explicit.
- [ ] Run pnpm verify:affected during implementation.
- [ ] Before an implementation commit, run build, lint, typecheck, test and size sequentially (pnpm run ci), plus React 18 and relevant Playwright projects.
- [x] Add appropriate Changesets only for actual package changes; never name the private data-grid-shadcn package.
- [x] Before archiving the implementation change, promote Durable decisions to ADRs and linked AGENTS.md rules.

## Implementation validation

- The headless lifecycle and hydration suites passed on React 18 and 19.
- The shadcn and HeroUI modal and sheet scenarios ran in Chromium. The shadcn Sheet exit scenario passed on its targeted rerun.
- The environment returned HTTP 403 while downloading Playwright WebKit.

## Specification-only validation record

- Repository guidance, relevant ADRs, OpenSpec layout and the current develop createContextStore implementation were read through GitHub.
- Public API, lifecycle and scenarios were reviewed for consistency with the discussion.
- No implementation, dependencies, tests, lockfiles, generated files or release metadata are changed.
- Local OpenSpec validation, formatting and the mandatory repository full gate could not be run because the selected execution environment is unavailable. No passing checks are claimed; the PR is a draft.
