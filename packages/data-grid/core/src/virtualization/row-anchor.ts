type RowPosition = { key: unknown; start: number; size: number }
type VirtualRowAnchorHost = {
	scrollElement: { scrollTop: number; scrollHeight: number; clientHeight: number } | null
	measurementsCache: readonly RowPosition[]
	getTotalSize: () => number
	getVirtualItems: () => readonly RowPosition[]
	getVirtualItemForOffset: (offset: number) => RowPosition | undefined
	scrollToOffset: (offset: number, options: { behavior: 'instant' }) => void
}

/** Keep the same point in a logical row while its preceding measurements are reset. */
export function createVirtualRowAnchor() {
	let pending: { id: string; displacement: number; offset: number; retries: number } | undefined
	let rendered: readonly RowPosition[] = []
	const active = (offset: number): boolean => {
		if (pending?.offset !== offset) pending = undefined
		return pending !== undefined
	}
	return {
		capture(host: VirtualRowAnchorHost, offset: number) {
			if (pending?.offset === offset) return
			const item =
				offset > 0
					? (rendered.find(({ start, size }) => offset >= start && offset < start + size) ??
						host.getVirtualItemForOffset(offset))
					: undefined
			pending =
				typeof item?.key === 'string' && offset >= item.start
					? { id: item.key, displacement: offset - item.start, offset, retries: 3 }
					: undefined
		},
		remember(host: VirtualRowAnchorHost) {
			rendered = host.getVirtualItems()
		},
		active,
		restore(host: VirtualRowAnchorHost, indexes: ReadonlyMap<string, number>, measureMounted: () => void): boolean {
			const request = pending
			const port = host.scrollElement
			if (!request || !port) return false
			// Use one scroll adjustment after rebuilding estimates and measuring the mounted window.
			host.getTotalSize()
			measureMounted()
			host.getTotalSize()
			if (pending !== request) return false
			const index = indexes.get(request.id)
			const item = index === undefined ? undefined : host.measurementsCache[index]
			if (item?.key !== request.id) {
				pending = undefined
				return false
			}
			const target = item.start + Math.min(request.displacement, Math.max(0, item.size - 1))
			// The viewport can still expose its previous scroll extent while padding updates.
			if (target > port.scrollHeight - port.clientHeight && request.retries-- > 0) return active(port.scrollTop)
			pending = undefined
			host.scrollToOffset(target, { behavior: 'instant' })
			return false
		},
		clear() {
			pending = undefined
			rendered = []
		},
	}
}
