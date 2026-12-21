## ADDED Requirements

### Requirement: Grid-owned item rendering

The grid SHALL call each collection renderer per mounted item, own keys and expose rowProps through useDataGridRow() above custom row roots. Cell SHALL derive its row from cell.row.

#### Scenario: Custom row in a virtual body

- **WHEN** a Body renderer returns a component that spreads rowProps on a supported row root
- **THEN** the row participates in measurement, positioning, pinning and navigation without an extra Row wrapper

### Requirement: Independent virtual axes

The grid SHALL enable axes explicitly. Bare true SHALL mean rows only. Column overscan SHALL default to three per side. All surfaces SHALL share visual column geometry and retain pinned columns.

#### Scenario: Column window alone

- **WHEN** only column virtualization is enabled and the center overflows
- **THEN** normal body height remains available and header, rows and footer align across the complete scroll range

#### Scenario: Adaptive layout changes

- **WHEN** the viewport grows until all tracks fit
- **THEN** adaptive widths match the ordinary grid and no columns are omitted

#### Scenario: Server rendering

- **WHEN** a column-windowed grid hydrates
- **THEN** initial client and server ranges agree and the measured range replaces the seed after mount

### Requirement: Lazy height measurement

Row virtualization SHALL use fixed estimates by default and SHALL measure only mounted rows with dynamic enabled.

#### Scenario: Tall content leaves the column window

- **WHEN** a dynamically measured row loses its tallest cell through scrolling
- **THEN** it retains its maximum measured height until the relevant content or layout changes

### Requirement: Editing across windows

Viewport eviction SHALL preserve published edit values and validation state without committing or cancelling the session.

#### Scenario: Return after scrolling

- **WHEN** a controlled editor remounts after leaving the rendered range
- **THEN** it reads its session value and errors without taking focus or scrolling back

### Requirement: Scrolling by identity

React tables SHALL expose scroll.toRow, scroll.toColumn and scroll.toCell in every mode without moving focus.

#### Scenario: Target outside both windows

- **WHEN** toCell targets an available row and column outside both rendered ranges
- **THEN** the grid reveals the cell within the unoccluded viewport and corrects estimated positions as needed

#### Scenario: Unavailable target

- **WHEN** a target is hidden, filtered out or on another page
- **THEN** neither axis moves and the model remains unchanged

### Requirement: Collection migration

Body, Row, Header, HeaderRow, Footer and FooterRow SHALL render individual items through their function children. Structural table composition and leaf content wrappers SHALL remain available.

#### Scenario: Explicit item props

- **WHEN** a caller supplies Row with row and Cell with cell
- **THEN** the grid owns iteration and stable keys, and the Cell type rejects a separate row prop

### Requirement: Logical geometry across mutations

The grid SHALL retain full scroll extent and align rendered surfaces using the same ordered leaf positions. Structural changes SHALL preserve the leading visible center column and its displacement within reachable bounds.

#### Scenario: A preceding column disappears

- **WHEN** a user hides a column before the partially visible anchor
- **THEN** the surviving anchor stays at its previous visual position where possible, including RTL

### Requirement: Logical navigation and drag

Keyboard and drag operations SHALL resolve positions using the complete visual order. Windowed accessible column counts and indices SHALL represent the full visible model.

#### Scenario: Navigate beyond mounted cells

- **WHEN** a keyboard move targets a cell beyond the mounted range
- **THEN** the grid reveals and focuses the logical destination and exposes its one-based index

#### Scenario: Autoscroll during reorder

- **WHEN** a drag crosses multiple windows
- **THEN** the active source remains registered through completion and the drop resolves against the full order

### Requirement: Bounded rendering

For a fixed viewport and track geometry, windowed rendering SHALL bound mounted data cells by the rendered rows and columns, including overscan, pins and active interaction exceptions.

#### Scenario: More offscreen columns

- **WHEN** only the number of distant columns grows while the window and track sizes stay unchanged
- **THEN** the number of mounted data cells remains unchanged
