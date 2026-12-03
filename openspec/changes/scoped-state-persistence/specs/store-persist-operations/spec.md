# Spec Delta

## ADDED Requirements

### Requirement: Controls act per storage

Every storage MUST expose restore, reset, flush and status. Multi-storage controls MUST expose
entries and settled flush results in configuration order. Reset MUST remove only that storage's
snapshot and restore its selected defaults.

#### Scenario: One storage rejects a write

- **WHEN** flushAll is called with two pending writes
- **THEN** the results preserve configuration order and independently report success or failure
