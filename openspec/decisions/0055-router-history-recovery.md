# 0055. Repair history after an owned push completes during a blocker

- Status: Superseded by [0057](./0057-router-disconnect-semantics.md)
- Recorded: 2026-12-29
- Related: [0053](./0053-router-edit-queue.md), [0054](./0054-router-blocked-merge.md)

## Decision

When a withdrawn loader has already pushed its own entry, replace that entry with the
surviving query. If no edits survive, restore the original position only after confirming
the replacement key and an idle router. When a survivor is blocked during withdrawal,
cancel the obsolete loader separately and submit the survivor for the application’s decision.

## Context, rationale and rejected alternatives

Replaying a push after the original push committed left the disconnected tab in Back
history. Replacing an empty edit alone left two equal URLs behind the cursor. React Router
cannot remove one history entry. Replacing it before stepping back keeps the cancelled
query out of Forward. A second Forward can reach a clean copy until a new push truncates
that branch. A POP blocker still controls the traversal.

A blocked survivor leaves the obsolete loader running. The queue resets its own blocked
attempt, cancels the loader with an unchanged replacement and retries only while that batch
is current. Automatically approving a survivor would bypass the application's decision.

Guards: `apps/docs/test/persist-pending-url.test.tsx` and
`packages/store-persist/src/url/adapter.test.ts`.
