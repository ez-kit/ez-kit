import { useCallback, useSyncExternalStore } from 'react'

import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

type ActiveColumn = {
	id: string | null
	listeners: Set<() => void>
}

const activeColumns = new WeakMap<object, ActiveColumn>()

function getActiveColumn(table: object): ActiveColumn {
	let active = activeColumns.get(table)
	if (!active) {
		active = { id: null, listeners: new Set() }
		activeColumns.set(table, active)
	}
	return active
}

export function useActiveDraggingColumn(table: object, enabled = true): string | null {
	const read = useCallback(() => (enabled ? (activeColumns.get(table)?.id ?? null) : null), [enabled, table])
	const subscribe = useCallback(
		(listener: () => void) => {
			if (!enabled) return () => {}
			const { listeners } = getActiveColumn(table)
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
		[enabled, table],
	)
	return useSyncExternalStore(subscribe, read, () => null)
}

export function useReportActiveDraggingColumn(table: object, columnId: string, isDragging: boolean): void {
	useSafeLayoutEffect(() => {
		if (!isDragging) return
		const active = getActiveColumn(table)
		active.id = columnId
		for (const listener of active.listeners) listener()
		return () => {
			if (active.id !== columnId) return
			active.id = null
			for (const listener of active.listeners) listener()
		}
	}, [table, columnId, isDragging])
}
