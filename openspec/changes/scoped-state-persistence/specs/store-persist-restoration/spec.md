# Spec Delta

## ADDED Requirements

### Requirement: Restoration follows the store and view lifetimes

The controller MUST restore automatically when its storage connects. An async timeout MUST
preserve current state and ignore late reads. A URL binding MUST follow committed observers,
including reactivating a cached store when its route returns.

#### Scenario: The user returns to a cached route

- **WHEN** a link opens the route with a fresh query
- **THEN** the cached store reads that query into the same instance
