# Delivery brief for one pull request

## Assignment

Implement the entire [change](proposal.md) in ez-kit. Read AGENTS.md, [design](design.md), [requirements](specs/data-grid-virtualization/spec.md), [execution checklist](tasks.md) and [verification guide](validation.md). Work through every checkpoint, fix findings, deliver a single ready-for-review PR into develop and monitor its checks. Do not merge, publish packages, deploy manually or close issues. A plan, prototype, local green run or draft PR alone does not finish the assignment.

The agreed public behavior is fixed. Resolve routine engineering choices by inspecting the base implementation and testing both kits. Work through each checkpoint without requesting approval between phases. Escalate only a missing permission, inaccessible service after recovery attempts, risk to unrelated work or an actual conflict in required behavior. Continue independent work. Report the exact blocker, evidence, work completed and smallest missing action. Never claim a pending gate passed.

## Workspace and ownership

Start on `feat/data-grid-column-virtualization`, originally cut from `origin/develop` at `dc72490228aa403b170f9fcd798d2dbdc407bc30`. The plan may be present as untracked files. Preserve it. If importing the handoff into a new checkout, fetch develop, look up the feature branch locally and remotely, resume existing work first and create from origin/develop only if absent. Extract the change directory at the repository root without overwriting newer edits. Record the actual base and any drift. Review differences before integrating upstream. Never reset a shared checkout or force-push.

One integration owner maintains this checklist, runs shared builds, resolves interfaces, verifies the combined diff and owns Git operations. Use parallel contributors where supported. Otherwise perform the same responsibilities sequentially. Assign disjoint writes by file and phase. A contributor returns changed paths, tests and counts, a failing counterexample before the fix, residual risks and dependencies. No independent commits, pushes or PRs. Avoid overlapping generated output, browser ports and .next writes.

| Responsibility      | Exclusive write scope during parallel work                                                              | Handoff                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Integration         | Public types, exports, use-data-grid, table, providers, shared wiring, structural CSS, package metadata | Publish interface shapes and fixture IDs first. Integrate changes to shared files centrally.    |
| Composition         | Body, virtual-body, row, composition-context, header/footer rows, item callbacks and their tests        | Return keyed row scope and actual kit root contract. Hand virtual-body to sizing after phase 2. |
| Geometry            | Pure utilities, sizing, anchor calculations and unit tests                                              | Return stable range and full-order lookup to integration.                                       |
| Interactions        | Cell, creating-row, editing session, filter lifecycle and unit tests                                    | Take cell only after composition migrates its props.                                            |
| Navigation and drag | Keyboard navigation, ARIA, drag modules, adapter-specific tests                                         | Consume scroll and geometry contracts. Request table/row wiring from integration.               |
| Browser and kits    | Kit adapters, examples, browser fixtures, Playwright and performance evidence                           | Own manifest and registry edits. Coordinate docs migrations with integration.                   |

Parallelize baseline discovery, API usage inventory and browser fixture design. Run phase 2 alongside pure geometry preparation after the baseline. Integrate 2 and 3 before attaching horizontal rendering. After phase 4, sizing and session work may proceed independently. Finalize navigation after sizing, then verify interactions together. Run final review against a frozen diff. A reviewer who did not write the relevant code should independently try to break geometry, editing and public types when available.

## Resume protocol

Keep a short execution log in the working change directory or persistent task notes. For each checkpoint record the step ID, tested tree or patch identifier, command, pass/fail/skip counts, elapsed time, fixture and evidence location, failure and resolution, next action. Use roles only in shared notes. Keep raw traces, profiles and generated reports outside the commit. Summarize portable results in the PR.

Mark boxes only after the relevant behavior and its tests are present. On resumption inspect git status, the full diff including untracked files, the latest log and last passing checkpoint. Re-run any gate invalidated by subsequent changes. A test failure reopens its owning step. Recheck all dependent gates after the fix. Never use an unchecked box or an unavailable test as evidence of success.

## Delivery report

Return the PR URL, base and head SHA, short migration example, links to changed docs and tests, actual browser and React 18 outcomes, before/after metrics, CI links and outstanding limits. If access prevents opening the PR, preserve the branch and exact PR title/body and state what remains. Keep implementation evidence separate from specification validation.
