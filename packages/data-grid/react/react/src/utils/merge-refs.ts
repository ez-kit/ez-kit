import type { Ref, RefCallback } from 'react'

/**
 * Compose positioning, drag and consumer refs onto one live element.
 *
 * **Memoise the result at the call site.** React calls a *changed* ref callback with `null` and
 * then with the node, so a fresh merge every render detaches and reattaches both refs — for the
 * drag adapter that means the draggable is re-registered mid-gesture.
 * Run callback cleanups in reverse attachment order on React 18 and React 19.
 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
	let detach: (() => void)[] = []
	return (node) => {
		const previous = detach
		detach = []
		for (const cleanup of previous.reverse()) cleanup()
		if (node === null) return

		for (const ref of new Set(refs)) {
			if (typeof ref === 'function') {
				const cleanup = ref(node)
				detach.push(
					typeof cleanup === 'function'
						? cleanup
						: () => {
								ref(null)
							},
				)
			} else if (ref) {
				ref.current = node
				detach.push(() => {
					ref.current = null
				})
			}
		}
	}
}
