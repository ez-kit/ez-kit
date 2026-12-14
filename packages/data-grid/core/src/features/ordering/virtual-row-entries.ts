type RowIdentity = { id: string }
type NumericRow = { index: number; start: number; size: number }
type VirtualRowEntry<TRow> = NumericRow & { row: TRow; isHeldOutOfWindow: boolean }

/** Join mounted positions to projected rows, retaining disjoint drag or composition sources. */
export function getVirtualRowEntries<TRow extends RowIdentity>(
	rows: readonly TRow[],
	mounted: readonly NumericRow[],
	measurements: readonly NumericRow[] | undefined,
	heldIds: readonly (string | null | undefined)[],
	indexes: ReadonlyMap<string, number> | null,
): VirtualRowEntry<TRow>[] {
	const entries: VirtualRowEntry<TRow>[] = []
	for (const { index, start, size } of mounted) {
		const row = rows[index]
		if (row) entries.push({ index, row, start, size, isHeldOutOfWindow: false })
	}

	const mountedCount = entries.length
	for (const id of heldIds) {
		if (!id) continue
		const index = indexes?.get(id) ?? rows.findIndex((row) => row.id === id)
		const row = rows[index]
		const item = measurements?.[index]
		if (row && item && !entries.some((entry) => entry.index === index)) {
			entries.push({ index, row, start: item.start, size: item.size, isHeldOutOfWindow: true })
		}
	}
	if (entries.length > mountedCount) entries.sort((left, right) => left.index - right.index)
	return entries
}

export type VirtualWindowSpan = { start: number; end: number }
export type VirtualWindowPads = { before: number; after: number }

const NO_PADS: VirtualWindowPads = { before: 0, after: 0 }

/** Reserve the omitted intervals around a measured window. An unmeasured window adds no pads. */
export function resolveVirtualWindowPads(
	windowSpan: VirtualWindowSpan | undefined,
	totalSize: number,
): VirtualWindowPads {
	return windowSpan
		? { before: Math.max(windowSpan.start, 0), after: Math.max(totalSize - windowSpan.end, 0) }
		: NO_PADS
}
