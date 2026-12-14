type DisplayRow = { id: string }
type DisplayTable<TRow extends DisplayRow> = {
	options: object
	getRowModel: () => { rows: readonly TRow[] }
	getTopRows?: () => readonly TRow[]
	getCenterRows?: () => readonly TRow[]
	getBottomRows?: () => readonly TRow[]
}

type PinnedOrder<TRow extends DisplayRow> = {
	top: readonly TRow[]
	center: readonly TRow[]
	bottom: readonly TRow[]
	order: readonly TRow[]
}

const NO_ROWS: readonly never[] = []
const pinnedOrders = /* @__PURE__ */ new WeakMap<object, PinnedOrder<DisplayRow>>()
const orderIndices = /* @__PURE__ */ new WeakMap<readonly (DisplayRow | string)[], ReadonlyMap<string, number>>()

/** Displayed rows in top, center and bottom order, including pins outside the current page. */
export function getRowDropOrder<TRow extends DisplayRow>(table: DisplayTable<TRow>): readonly TRow[] {
	if (!('enableRowPinning' in table.options) || !table.options.enableRowPinning) {
		return table.getRowModel().rows
	}

	const top = table.getTopRows?.() ?? NO_ROWS
	const center = table.getCenterRows?.() ?? table.getRowModel().rows
	const bottom = table.getBottomRows?.() ?? NO_ROWS
	if (!top.length && !bottom.length) return center

	// The row type follows the table used as the key. TanStack keeps these band references until
	// the order or model changes, so navigation and drag share one snapshot and one index.
	const previous = pinnedOrders.get(table) as PinnedOrder<TRow> | undefined
	if (previous?.top === top && previous.center === center && previous.bottom === bottom) return previous.order
	const order = [...top, ...center, ...bottom]
	pinnedOrders.set(table, { top, center, bottom, order })
	return order
}

/** Share a lazy ID index across displayed, projected and explicitly published orders. */
export function getRowIndexMap(order: readonly (DisplayRow | string)[]): ReadonlyMap<string, number> {
	let indices = orderIndices.get(order)
	if (!indices) {
		indices = new Map(order.map((item, index) => [typeof item === 'string' ? item : item.id, index]))
		orderIndices.set(order, indices)
	}
	return indices
}

/** A published virtual order wins over the full displayed model for mounted drag indices. */
export function getRowDropIndex(
	table: DisplayTable<DisplayRow>,
	published: readonly string[] | null,
	rowId: string,
): number {
	return getRowIndexMap(published ?? getRowDropOrder(table)).get(rowId) ?? -1
}
