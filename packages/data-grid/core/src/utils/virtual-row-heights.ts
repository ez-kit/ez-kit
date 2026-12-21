type RowMeasurePart = 'row' | 'panel'
type Measurement = { row?: number; editor?: number; panel?: number }

/**
 * Heights follow logical IDs across sorting, pinning and drag projection. A horizontal window can
 * reveal taller content but leaves the row's maximum in place. Expanded panels and temporary edit
 * growth contribute to the current height without changing that maximum.
 *
 * @internal Used by the React adapter's mounted row observer.
 */
export function createVirtualRowHeights() {
	const measured = new Map<string, Measurement>()
	const panels = new Set<string>()
	let editId: string | null = null
	let expanded = (_id: string): boolean => false

	const floor = (id: string) => {
		const record = measured.get(id)
		return (editId === id ? record?.editor : undefined) ?? record?.row
	}
	return {
		floor,
		has: (id: string) => measured.has(id),
		panel: (id: string) => (expanded(id) ? (measured.get(id)?.panel ?? 0) : 0),
		record(id: string, part: RowMeasurePart, height: number) {
			const record = measured.get(id) ?? {}
			if (part === 'panel') {
				if (record.panel === height) return false
				record.panel = height
				panels.add(id)
			} else {
				const key = editId === id ? 'editor' : 'row'
				const previous = record[key]
				if (previous !== undefined && height <= previous) return false
				record[key] = height
			}
			measured.set(id, record)
			return true
		},
		setLayout(editing: string | null, isExpanded: (id: string) => boolean, changed: (id: string) => void) {
			if (editId !== editing) {
				const previous = editId
				editId = editing
				if (previous !== null) {
					const record = measured.get(previous)
					if (record) delete record.editor
					changed(previous)
				}
			}
			for (const id of panels) if (expanded(id) !== isExpanded(id)) changed(id)
			expanded = isExpanded
		},
		clear() {
			if (measured.size === 0) return false
			measured.clear()
			panels.clear()
			return true
		},
	}
}
