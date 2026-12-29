# 0050. Publish the destination route after URL reconciliation

- Status: Accepted
- Recorded: 2026-12-28
- Related: [0030](./0030-cached-render-candidate-ownership.md), [0046](./0046-provider-url-observers.md), [0049](./0049-provider-url-first-render.md)

## Decision

On reactivation or navigation, publish the destination route and children after the shared store
has reconciled the URL. Keep the mounted subtree and store identity. Same-address cache readers
inside the Provider may read its private candidate before registration.

## Context, rationale and rejected alternatives

A query keyed by both route ID and page could request B5 between A5 and B7. A temporary
selector projection skipped that request only for bound selectors, ran merge twice and left
the real store vulnerable to overwriting a child layout edit. The React Router adapter holds
the previous children and location and route contexts through the reconciliation commit.
A layout update publishes the destination before paint. This costs a follow-up render, keeps
native subscriptions attached to one instance and avoids mutating live stores during render.
The cache fallback is local to the same group, container and serialized address. Outside readers
still require a committed cache entry.

Guards: `apps/docs/test/persist-query-routes.test.tsx`, `apps/docs/test/persist-query-tabs.test.tsx`
and `packages/va-store/src/persist/url-activation.test.tsx`.
