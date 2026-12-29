# 0053. Acknowledge URL edits across superseding navigations

- Status: Superseded by [0057](./0057-router-disconnect-semantics.md)
- Recorded: 2026-12-28
- Related: [0032](./0032-router-state-and-navigation-identity.md), [0052](./0052-router-owner-disconnect.md)

## Decision

Each React Router persist provider keeps one queue of pending edits. An edit carries its
activation identity, patch, history mode and completion promise. A replacement command
inherits the surviving edits. Only the current batch can settle them. Use push when any
surviving edit requests it, otherwise replace.

## Context, rationale and rejected alternatives

A loader can be superseded while its edits are still present in the next target. Completing
each edit with the first navigation's result left successfully saved stores dirty. Keeping
only a merged query also lost the requested Back entry when another owner disconnected.
A unique identity per activation separates two visits to the same tab.

Reset an owned blocked command on disconnect. If no edits remain, this needs no navigation.
An already running loader requires a replacement and can cause another request. Leave
application blockers alone, even if they target an identical URL.

Guards: `packages/store-persist/src/url/adapter.test.ts`, `apps/docs/test/persist-blocker.test.tsx`
and `apps/docs/test/persist-pending-url.test.tsx`.
