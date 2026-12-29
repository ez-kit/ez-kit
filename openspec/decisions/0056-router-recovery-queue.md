# 0056. Keep URL recovery separate from ordinary writes

- Status: Superseded by [0057](./0057-router-disconnect-semantics.md)
- Recorded: 2026-12-29
- Related: [0054](./0054-router-blocked-merge.md), [0055](./0055-router-history-recovery.md)

## Decision

The provider queue distinguishes idle, writing, blocked over a running loader, and recovering.
During recovery, project edits over the saved query and wait for cleanup to commit before
dispatching them. A surviving push may reuse a committed push. With only replace edits,
sanitize the extra entry, wait for the original location key to commit, then apply the edits.
If the application rejects cleanup, reconcile active readers with the actual location.

## Context, rationale and rejected alternatives

An empty batch cannot identify an idle queue. An outstanding repair can still own the next
history transition. Using the current address at that point leaks a withdrawn page into
new edits. Replacing a pushed entry with a surviving replace also leaves Back one step
short. Restoring the original position can cost two loader calls, one for the clean copy
and one for the traversal. React Router exposes no operation for removing an entry.
A rejected correction may leave a previously acknowledged location key unchanged,
so ordinary change detection alone cannot synchronize the active tab.

Guards: `packages/store-persist/src/url/adapter.test.ts` and
`apps/docs/test/persist-pending-url.test.tsx`.
