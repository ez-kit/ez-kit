# 0046. Provider ownership of URL persistence

- Status: Accepted
- Recorded: 2026-12-25
- Related: [0030](./0030-cached-render-candidate-ownership.md), [0032](./0032-router-state-and-navigation-identity.md), [0033](./0033-snapshot-persistence.md)

## Decision

A store Provider's optional `persist.url` defaults to true. Only committed Providers with URL
sync enabled own a query connection. The last enabled observer leaving cancels pending writes.
Reconnecting uses the configured restore behavior. Store lifetime, cache ownership and other
persistence sources remain independent of URL participation.

## Context, rationale and rejected alternatives

Tabs can keep hidden views mounted. A mounted cache observer still needs its instance and local
storage subscriptions, while the selected tab alone should own shared query keys. A separate
commit-phase subscription lets React release the outgoing owner before connecting the next.
Counting enabled Providers preserves a shared cached instance's connection when just one leaves.

Checking the current boolean at write time would accept a stale write after A → B → A. Disconnecting
the query binding invalidates its generation and cancels its timer. The router still owns query
removal, and reconnecting may publish a fresh snapshot with `restoreBehavior: 'store'`.
The application supplies the selection signal so the store has no dependency on a tab library.

Guards: `zu-store/src/persist/url-provider-activity.test.tsx` covers mounted tabs and throttled writes.
The two bindings' `persist/snapshot.test.tsx` suites cover queued flushes, independent storage and
shared cached observers.
