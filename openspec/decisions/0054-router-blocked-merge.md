# 0054. Track running loaders separately from blocked URL edits

- Status: Superseded by [0057](./0057-router-disconnect-semantics.md)
- Recorded: 2026-12-29
- Related: [0032](./0032-router-state-and-navigation-identity.md), [0052](./0052-router-owner-disconnect.md), [0053](./0053-router-edit-queue.md)

## Decision

Keep the running loader's edits until a replacement actually starts. Respect application
blockers and recheck the navigation key before recovery. Only a queue-owned replacement
of the unchanged committed URL may proceed automatically to cancel an owned loader.

## Context, rationale and rejected alternatives

A blocked merge leaves the previous loader running. Rejecting the entire merge incorrectly
marked the first store dirty and lost its cancellation handle. The queue retains that batch
by location key and can settle it independently in either completion order.

React Router has no targeted abort for navigation loaders. Revalidation reloads the pending
target. Navigating immediately over an application blocker can erase its decision. Instead
wait for reset, proceed, or completion of the original loader. React Router can commit that
loader and clear its blockers before the queue gets control. In that case recover the saved
query with a replacement only if the stale key still owns the location. This can cause a
transient history update and another loader request. Never proceed an application blocker
or a command that carries a surviving edit.

Guards: `packages/store-persist/src/url/adapter.test.ts` and
`apps/docs/test/persist-pending-url.test.tsx`.
