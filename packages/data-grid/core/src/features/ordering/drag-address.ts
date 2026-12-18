/** The order a drag changes. */
export const DragAxis = { Row: 'row', Column: 'column', Sorting: 'sorting' } as const
export type DragAxis = (typeof DragAxis)[keyof typeof DragAxis]

/** The list a drag operates on. Table columns can be visible in both lists. */
export const DragSurface = { Table: 'table', Panel: 'panel' } as const
export type DragSurface = (typeof DragSurface)[keyof typeof DragSurface]

type DragPartition = { axis: DragAxis; surface: DragSurface }
type RegisteredItem = { id: string | number; type?: string | number | symbol }
type IndexedItem = { id: string | number; sortable?: { index?: number; group?: string | number | symbol } }

const axes: readonly string[] = Object.values(DragAxis)
const surfaces: readonly string[] = Object.values(DragSurface)

function partitionKey({ axis, surface }: DragPartition): string {
	return `${axis}:${surface}`
}

function registeredId(item: DragPartition & { id: string }): string {
	return `${partitionKey(item)}:${item.id}`
}

function readPartition(key: RegisteredItem['type']): DragPartition | null {
	if (typeof key !== 'string') return null
	const parts = key.split(':')
	const [axis, surface] = parts
	return parts.length === 2 &&
		axis !== undefined &&
		axes.includes(axis) &&
		surface !== undefined &&
		surfaces.includes(surface)
		? { axis: axis as DragAxis, surface: surface as DragSurface }
		: null
}

function readId(id: string | number): string | null {
	const text = String(id)
	const first = text.indexOf(':')
	const second = first < 0 ? -1 : text.indexOf(':', first + 1)
	return second < 0 ? null : text.slice(second + 1)
}

function readSource(item: RegisteredItem | null) {
	if (!item) return null
	const partition = readPartition(item.type)
	const sourceId = readId(item.id)
	return partition && sourceId !== null ? { ...partition, sourceId } : null
}

function readPair(source: RegisteredItem | null, target: RegisteredItem | null, allowedTargetId?: string | null) {
	if (!source || !target || source.type !== target.type) return null
	const address = readSource(source)
	const targetId = allowedTargetId ?? readId(target.id)
	return address && targetId !== null && targetId !== address.sourceId ? { ...address, targetId } : null
}

export const AnchorSide = { Before: 'before', After: 'after' } as const
export type AnchorSide = (typeof AnchorSide)[keyof typeof AnchorSide]
export type DragAnchor = { side: AnchorSide; id: string }

function anchor(members: Iterable<IndexedItem>, sourceId: string | number, group: unknown): DragAnchor | null {
	let sourceIndex: number | undefined
	for (const { id, sortable } of members) {
		if (!sortable || sortable.group !== group || String(id) !== String(sourceId)) continue
		sourceIndex = sortable.index
		break
	}
	if (typeof sourceIndex !== 'number') return null

	let after: DragAnchor | null = null
	for (const { id, sortable } of members) {
		if (!sortable || sortable.group !== group) continue
		if (sortable.index === sourceIndex - 1) return { side: AnchorSide.Before, id: String(id) }
		if (!after && sortable.index === sourceIndex + 1) after = { side: AnchorSide.After, id: String(id) }
	}
	return after
}

function hasTravelled(start: DragAnchor | null, end: DragAnchor | null): boolean {
	return start !== null && end !== null && (start.side !== end.side || start.id !== end.id)
}

export const dragAddressModel = {
	partitionKey,
	registeredId,
	readSource,
	readPair,
	anchor,
	hasTravelled,
}
