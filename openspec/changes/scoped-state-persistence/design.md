## Decisions

Snapshot persistence builds controllers over `StorePort`. A named key-based snapshot uses the
store's structural cache address when present. Direct object bindings exchange snapshots without
a name, and string storage opts into JSON encoding. Multiple storages select disjoint fields.
See [ADR 0033](../../decisions/0033-snapshot-persistence.md).

React Router publishes a shared query service. Committed observers activate the URL binding,
and returning to a cached route rereads its current query. Navigation tracks generated location
keys and preserves the application's location state. See
[ADR 0032](../../decisions/0032-router-state-and-navigation-identity.md).

The release versions packages independently under the breaking minor exception in
[ADR 0029](../../decisions/0029-scoped-persistence-minor-exception.md).
