# Spec Delta

## ADDED Requirements

### Requirement: Each storage selects its own fields

A store MUST explicitly select its storage. A multi-storage configuration MUST reject
overlapping selections before reading. Reactive adapters MUST signal updates after their changes
are visible to reads.

#### Scenario: The URL and local storage use separate selections

- **WHEN** one source selects query filters and another selects column order
- **THEN** each source restores only the fields it owns
