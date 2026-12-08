# Future implementation tasks

Status: not started. The user authorized specification only. These unchecked tasks are a plan, not authorization to implement.

## 1. Validate design and packaging

- [ ] Verify supported shadcn/Radix, HeroUI, React Aria and React versions from the implementation checkout.
- [ ] Confirm modal/sheet primitives, native presence, refs and focus restoration ordering in a small browser fixture.
- [ ] Settle isolated adapter package/registry locations and styling distribution without private data-grid imports.
- [ ] Finalize the internal adapter exit-policy/focus bridge and runtime branding while preserving the public API in design.md.
- [ ] Re-read applicable AGENTS.md files and relevant ADRs before editing packages/docs.

## 2. Implement headless lifecycle only after authorization

- [ ] Scaffold @ez-kit/overlay-react with pnpm pkg:new and existing package conventions.
- [ ] Implement createContextStore-based instance ownership, stable commands and per-record selectors.
- [ ] Implement defineOverlay and all three open overloads with props/result inference.
- [ ] Implement update, close, closeAll, exactly-once result, committed-removal closed and resource disposal.
- [ ] Handle early opens/closes, render errors, Strict Mode replay, genuine provider disposal and SSR.
- [ ] Expose the narrow current-instance lifecycle hook for kit adapters, without raw state mutation.

## 3. Implement separate kit integrations only after authorization

- [ ] Add shadcn modal and sheet shells without modifying vendored primitives.
- [ ] Add HeroUI modal and sheet shells using verified supported primitives.
- [ ] Track all presence parts; support reduced motion, cancelled animations and bounded fallback.
- [ ] Integrate Radix autofocus interception and HeroUI native restoration/fallback without competing focus calls.
- [ ] Coordinate focus for independent stacked windows, closeAll and provider teardown.
- [ ] Add one shared edit-window example for both kits, reusable and inline confirmation, and inline data/update.

## 4. Component and type verification

- [ ] Type-test required props, inference of result, wrong resolve values, invalid update fields, all overloads and callback-session lack of update.
- [ ] Test shallow functional updates and preservation of component state/key.
- [ ] Test command reentrancy, duplicate completion, stale callbacks, close-before-mount and updates-after-close.
- [ ] Test all result reasons and preserve resolved outcomes during provider disposal.
- [ ] Test provider isolation, caller virtualization/unmount and correct host-context inheritance.
- [ ] Test stable command identity and no list/unrelated-entry rerenders caused by overlay state writes.
- [ ] Test Strict Mode cleanup/replay, render-error propagation, disposal and no retained resources.
- [ ] Test server rendering, hydration and React 18/19 headless compatibility using the repo harness.

## 5. Browser verification

- [ ] Run modal and sheet cases in both kit fixtures.
- [ ] Test actual exit timing, unequal backdrop/content durations, reduced motion and forced fallback.
- [ ] Test keyboard initial focus, Tab/Shift+Tab, Escape, outside click, close buttons and programmatic close.
- [ ] Test removed/recreated virtualized opener, disabled/hidden/inert targets and provider fallback.
- [ ] Test stacked windows, opening while another exits, closeAll and provider teardown without focus stealing.
- [ ] Test HeroUI native focus ordering in supported browsers, including WebKit if timing depends on frames.
- [ ] Verify ARIA names/descriptions, focus trapping, scroll lock and portal behavior.
- [ ] Measure production list mounting only if making performance claims; report methodology rather than a universal speedup.

## 6. Documentation and release verification

- [ ] Add package README and docs examples, document when local state is simpler.
- [ ] Add docs/type guards where required by repository conventions.
- [ ] Validate tree-shaking and set measured size budgets with dependency exclusions.
- [ ] Add the headless package to the root React 18 test selection; keep adapter peer matrices explicit.
- [ ] Run pnpm verify:affected during implementation.
- [ ] Before an implementation commit, run build, lint, typecheck, test and size sequentially (pnpm run ci), plus React 18 and relevant Playwright projects.
- [ ] Add appropriate Changesets only for actual package changes; never name the private data-grid-shadcn package.
- [ ] Before archiving the implementation change, promote Durable decisions to ADRs and linked AGENTS.md rules.

## Specification-only validation record

- Repository guidance, relevant ADRs, OpenSpec layout and the current develop createContextStore implementation were read through GitHub.
- Public API, lifecycle and scenarios were reviewed for consistency with the discussion.
- No implementation, dependencies, tests, lockfiles, generated files or release metadata are changed.
- Local OpenSpec validation, formatting and the mandatory repository full gate could not be run because the selected execution environment is unavailable. No passing checks are claimed; the PR is a draft.
