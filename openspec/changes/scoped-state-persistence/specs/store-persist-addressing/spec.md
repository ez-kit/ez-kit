# Spec Delta

## ADDED Requirements

### Requirement: Keyed snapshots use stable store addresses

A keyed snapshot MUST use the configured name and the store's structural identity when scoped.
The same configuration MUST reproduce its snapshot key on reload.

#### Scenario: Two cache scopes share a store name

- **WHEN** the same group and id are opened under two different scopes
- **THEN** each scope restores its own snapshot
