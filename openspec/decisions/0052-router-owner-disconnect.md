# 0052. Isolate sibling readers and discard disconnected URL edits

- Status: Accepted for sibling readers. Disconnect handling superseded by [0057](./0057-router-disconnect-semantics.md)
- Recorded: 2026-12-28
- Related: [0032](./0032-router-state-and-navigation-identity.md), [0046](./0046-provider-url-observers.md), [0051](./0051-router-navigation-coordination.md)

## Decision

Coordinate reader publication per direct child branch, including children in fragments.
On disconnect, supersede only a pending Data Router navigation identified as our own.
Rebuild it from the committed URL and the remaining owners' pending edits.

## Context, rationale and rejected alternatives

A single descendant count made an unrelated nested Provider expose the next route to a
sibling query before its page was restored. Holding every route context also held up nested
tab selection and let the outgoing tab read the incoming page. Separate reader branches let
selection reach nested owners while sibling readers wait. An opaque component that both reads
the route and selects nested owners still shares one route context.

Disconnecting the store invalidates queued work, but a loader already has a navigation target.
React Router can supersede it with a replace, which may run loaders again. Each command retains
the edits included in its target because the previous command can reject before the owner
disconnects. A newer application navigation always wins.

Guards: `apps/docs/test/persist-query-routes.test.tsx`, `apps/docs/test/persist-pending-url.test.tsx`
and `packages/store-persist/src/url/adapter.test.ts`.
