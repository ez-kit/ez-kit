# 0051. Coordinate navigation at the router provider

- Status: Accepted
- Recorded: 2026-12-28
- Related: [0032](./0032-router-state-and-navigation-identity.md), [0046](./0046-provider-url-observers.md), [0050](./0050-url-reader-ordering.md)

## Decision

ReactRouterPersistProvider coordinates one navigation per router subtree. Outer stores pass
selection changes to nested owners before reconciliation. Innermost readers receive location,
route matches and loader data together after reconciliation.

## Context, rationale and rejected alternatives

Holding each nested subtree independently allowed the outgoing tab to read another tab's
page when both matched the same path pattern. It also exposed the new page with an old
route ID. Holding the entire router subtree would likewise delay selection. The router provider
publishes a single completion signal after the port has processed navigation. Each inner
reader keeps its previous router inputs until then. Local activation without navigation
still waits for the owner's connection.

React Router 8 publishes loader data separately from its state context. Detect this optional
context for older peers. Application contexts outside the reader boundary have independent
timing. Derive query IDs inside the boundary when combining them with restored store fields.

Guards: `apps/docs/test/persist-nested-tabs.test.tsx` and `apps/docs/test/persist-data-router.test.tsx`.
