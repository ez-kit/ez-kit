import { createContext, useCallback, useContext, useMemo, useState } from 'react'

import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

import type { VirtualItem, Virtualizer } from '@tanstack/react-virtual'

type RowVirtualizer = Virtualizer<HTMLDivElement, Element>

type VirtualContextValue = {
	rowVirtualizer: RowVirtualizer | null
	rowDynamic: boolean
	rowScrollMargin: number
	virtualItems?: readonly VirtualItem[]
}

type FlowSection = 'header' | 'creating' | `draft-${string}`
type ReportFlowHeight = (section: FlowSection, height: number) => void

const VirtualContext = createContext<VirtualContextValue>({
	rowVirtualizer: null,
	rowDynamic: false,
	rowScrollMargin: 0,
})
const RowWindowContext = createContext<{ enabled: boolean; reportFlow: ReportFlowHeight | null }>({
	enabled: false,
	reportFlow: null,
})

/** In-flow content above the virtual body remains in scrollport coordinates. */
export function useVirtualFlowHeights() {
	const [heights, setHeights] = useState<Record<string, number>>({})
	const report = useCallback<ReportFlowHeight>((section, height) => {
		setHeights((previous) => {
			if ((previous[section] ?? 0) === height) return previous
			const next = { ...previous, [section]: height }
			if (height === 0) Reflect.deleteProperty(next, section)
			return next
		})
	}, [])
	return { scrollMargin: Object.values(heights).reduce((sum, h) => sum + h, 0), report }
}

/** Sticky bands and in-flow content share one height observer per mounted section. */
export function useRowSectionRef<T extends HTMLElement>(section: FlowSection | 'footer', sticky = false) {
	const { reportFlow } = useContext(RowWindowContext)
	const report = section === 'footer' || sticky ? null : reportFlow
	const [node, setNode] = useState<T | null>(null)
	useSafeLayoutEffect(() => {
		if (!node) return
		const property = section === 'footer' ? '--dg-footer-height' : '--dg-header-height'
		const wrapper = sticky ? node.closest<HTMLElement>('[data-slot="table-wrapper"]') : null
		if (!wrapper && !report) return
		const reportHeight = (height: number) => {
			if (report && section !== 'footer') report(section, height)
		}
		const measure = () => {
			const height = node.getBoundingClientRect().height
			if (wrapper) wrapper.style.setProperty(property, `${String(height)}px`)
			else reportHeight(height)
		}
		measure()
		const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
		observer?.observe(node, { box: 'border-box' })
		return () => {
			observer?.disconnect()
			wrapper?.style.removeProperty(property)
			reportHeight(0)
		}
	}, [node, report, section, sticky])
	return sticky || report ? setNode : undefined
}

export function VirtualProvider({
	rowVirtualizer,
	rowDynamic = false,
	rowScrollMargin = 0,
	reportFlow = null,
	children,
}: {
	rowVirtualizer: RowVirtualizer | null
	rowDynamic?: boolean
	rowScrollMargin?: number
	reportFlow?: ReportFlowHeight | null
	children: React.ReactNode
}) {
	// A stable virtualizer mutates its window in place. Publish the item snapshot so
	// retained JSX observes vertical scroll and measurement changes.
	const virtualItems = rowVirtualizer?.getVirtualItems()
	const value = useMemo(
		() => ({ rowVirtualizer, rowDynamic, rowScrollMargin, ...(virtualItems ? { virtualItems } : {}) }),
		[rowVirtualizer, rowDynamic, rowScrollMargin, virtualItems],
	)
	const enabled = rowVirtualizer !== null
	const mode = useMemo(() => ({ enabled, reportFlow }), [enabled, reportFlow])
	return (
		<RowWindowContext.Provider value={mode}>
			<VirtualContext.Provider value={value}>{children}</VirtualContext.Provider>
		</RowWindowContext.Provider>
	)
}

export function useVirtualContext(): VirtualContextValue {
	return useContext(VirtualContext)
}

/** Allows body fallbacks and creation to follow mode changes without observing scroll frames. */
export function useRowWindowEnabled(): boolean {
	return useContext(RowWindowContext).enabled
}
