## Purpose

Defines explicit execution of selected-row deletion so applications control bulk requests and partial-failure semantics instead of inheriting an implicit per-row loop.

## ADDED Requirements

### Requirement: Bulk deletion requires its own executor

Enabled bulk deletion SHALL require an explicit bulk onDelete handler. The grid SHALL NOT fall back to single-row onDelete. A connector-provided deleteMany handler SHALL satisfy this requirement. Invalid dynamic configuration SHALL identify the missing bulk executor.

#### Scenario: Single delete alone

- **WHEN** bulk is enabled and only a single-row onDelete is available
- **THEN** configuration is rejected and no per-row deletion loop is started

#### Scenario: Connector supplies executor

- **WHEN** bulk is explicitly enabled and a connected source supplies deleteMany
- **THEN** the connector installs a bulk handler without requiring the consumer to duplicate it

### Requirement: One bulk invocation per confirmed action

Bulk deletion SHALL pass the selected IDs to its executor in one call. When confirmation is
required, opening the prompt SHALL capture those IDs and use their count. A successful operation
SHALL clear only the submitted IDs in the original dataset.

#### Scenario: Confirm across pages

- **WHEN** a user stages a bulk delete for selected IDs on several pages
- **THEN** the confirmation counts every target ID
- **AND** the handler receives those same IDs once, including IDs whose row instances are unavailable
- **AND** successful resolution clears only their selection

#### Scenario: Bulk failure

- **WHEN** the bulk handler rejects
- **THEN** no automatic single-delete fallback runs and selection is not cleared as if the whole batch succeeded

### Requirement: Optional retention of original selected records

With `selection.keepRows` enabled, the grid SHALL keep available original records by selected
ID in `state.rowSelectionData` and pass those records to the executor as `originalRows`.
Controlled state may supply records for selected IDs that have yet to load.

#### Scenario: A selected record is unavailable

- **WHEN** a selected ID has no known original record
- **THEN** the executor still receives the ID in `rowIds`
- **AND** `originalRows` omits that ID

### Requirement: Application-owned sequential deletion

Applications requiring multiple single deletes SHALL provide an explicit bulk handler implementing that behavior. The grid SHALL NOT infer per-row success from arbitrary response envelopes or implement a partial-success protocol in this version.

#### Scenario: Explicit loop

- **WHEN** a project's bulk handler performs sequential API calls and stops on an error
- **THEN** the project owns partial-success reconciliation and the grid performs no additional delete calls
