# Spec Delta

## ADDED Requirements

### Requirement: A snapshot carries one version

The snapshot MUST carry the version of its selected state. An older version MUST be migrated
before validation, a valid migrated snapshot MUST be written at the new version, and a future
version MUST block writes.

#### Scenario: An older backend snapshot is restored

- **WHEN** the adapter supplies a snapshot below the configured version
- **THEN** migration and validation run before applying the snapshot
