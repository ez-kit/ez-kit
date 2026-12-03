# 0033. Explicit snapshot persistence

- Status: Accepted
- Recorded: 2026-11-30
- Related: [0028](./0028-scoped-state-persistence.md), [0030](./0030-cached-render-candidate-ownership.md), [0032](./0032-router-state-and-navigation-identity.md)

## Decision

Snapshot middleware takes an explicit storage and one version per snapshot. Custom sources can
subscribe to external changes. String storage uses an opt-in JSON wrapper. Valtio and Zustand share
the contract and reconciliation through StorePort. One React Router provider publishes navigation to the application. Stores declare a query adapter
in their persistence options. Query bindings follow view observers independently of the cached store. Multiple snapshot sources
select distinct, stable sets of fields. Duplicate fields fail at store creation. Per-storage controls and flush results follow
configuration order.

## Context

A one-source store can put its persistence options in its initializer. URL adapters retain readable
query parameters and publish navigation to the binding. URL absence restores field defaults
while the route is active. The field-based persistence engine and its public entry points are removed.
This release ships as a breaking minor under the exception in ADR 0029.
