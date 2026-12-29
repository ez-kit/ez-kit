# 0049. URL restoration before the first Provider child render

- Status: Accepted
- Recorded: 2026-12-28
- Related: [0030](./0030-cached-render-candidate-ownership.md), [0046](./0046-provider-url-observers.md)

## Decision

React Router supplies the current location separately from the stable subscription registry.
A private managed store may read that location during construction, including on the server.
Keep the original defaults for missing fields and resets. Apply the same decoding, validation
and merge rules as on navigation. An unchanged snapshot at commit needs no second application.

Reconcile retained instances during commit, delaying new readers when URL restoration is
needed. Keep existing readers mounted during navigation. Disabled observers skip URL seeding.
Only committed owners may subscribe or write.

## Context, rationale and rejected alternatives

A query can start as soon as its component mounts. Restoring a deep link in an effect alone
can issue requests for both defaults and restored state. A readiness hook in every consumer
duplicates the same ordering constraint. Mutating a retained instance during a speculative
render can leak abandoned navigation to live subscribers. A private instance has no such
readers. Asynchronous storage remains independent of this synchronous path.

Guards: both store bindings exercise server rendering, hydration and retained stores in
`src/persist/provider-url-seed.test.tsx`.
