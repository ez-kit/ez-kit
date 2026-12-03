## Coverage

- Snapshot tests exercise first restore, explicit retry, reset and subsequent edits,
  async acknowledgement, storage-specific status and disjoint projections.
- React Router tests exercise history state, blockers, cancellation, React commits and navigating
  during a pending write. The binding tests exercise Back and returning to a cached route.
- The package declaration fixture uses only public snapshot entry points.
- The docs examples expose the same storage, validation and router contracts as the packages.
