import { EditingMode } from '@ez-kit/data-grid-core'
import { createContext, useContext, useRef, useState } from 'react'

import { useSafeLayoutEffect } from '../utils/use-safe-layout-effect'

import { useDataGridState, useDataGridTable } from './table-context'
import { useGridEventListener, useGridEventRoot } from './use-grid-event-listener'

import type { Dispatch, KeyboardEvent as ReactKeyboardEvent, ReactNode, SetStateAction } from 'react'

export const EDITING_CELL_ATTR = 'data-editing-cell'

const OVERLAY_SELECTOR = '[role="dialog"], [role="listbox"], [role="menu"], [data-radix-popper-content-wrapper]'
const FOCUSABLE_SELECTOR = 'input, select, textarea, button, [contenteditable="true"], [tabindex]:not([tabindex="-1"])'

type EditAddress = { rowId: string | null; columnId: string; input: Element }

const CellEditContext = createContext<EditAddress | null>(null)
// The grid remembers that the current session mounted even while its editor is outside the window.
const mountedEdits = new WeakMap<object, object>()
const editorKeyEvents = new WeakSet<KeyboardEvent>()

/** Record React ancestry for keyboard events from a portalled editor control. */
export function markEditorKeyEvent(event: ReactKeyboardEvent): void {
	editorKeyEvents.add(event.nativeEvent)
}

function editorIn(root: Element | null): HTMLElement | undefined {
	for (const editor of root?.querySelectorAll<HTMLElement>(`[${EDITING_CELL_ATTR}]`) ?? []) {
		if (editor.closest('[data-slot="grid-root"]') === root) return editor
	}
}

function hitsScrollbar(event: Event, target: Element): boolean {
	if (!(event instanceof MouseEvent && target instanceof HTMLElement && target.hasAttribute('data-scrollport')))
		return false
	const rect = target.getBoundingClientRect()
	const x = event.clientX - rect.left - target.clientLeft
	const y = event.clientY - rect.top - target.clientTop
	return x < 0 || y < 0 || x >= target.clientWidth || y >= target.clientHeight
}

/** Only an active composition keeps its editor in the window. */
export function useComposingEditCell(): EditAddress | null {
	return useContext(CellEditContext)
}

export function CellEditSession({ children }: { children: ReactNode }) {
	const [composition, setComposition] = useState<EditAddress | null>(null)
	return (
		<CellEditContext.Provider value={composition}>
			<CellEditHandlers
				composition={composition}
				setComposition={setComposition}
			/>
			{children}
		</CellEditContext.Provider>
	)
}

function CellEditHandlers({
	composition,
	setComposition,
}: {
	composition: EditAddress | null
	setComposition: Dispatch<SetStateAction<EditAddress | null>>
}) {
	const table = useDataGridTable()
	const mode = table.options.editing?.mode
	const canCompose =
		table.grid.virtualization !== undefined &&
		(table.options.editing !== undefined || table.options.creating !== undefined)
	const activeEdit = useDataGridState((state) => {
		/* eslint-disable @typescript-eslint/no-unnecessary-condition -- editing is an optional runtime feature. */
		return state.editing?.rowId != null ? state.editing.initialValues : null
		/* eslint-enable @typescript-eslint/no-unnecessary-condition */
	})
	const session = mode === EditingMode.Cell ? activeEdit : null
	const enabled = session !== null
	const pendingFocus = useRef<Event | null>(null)
	const getRoot = useGridEventRoot()
	const getEditor = () => editorIn(getRoot())
	const isInside = (target: EventTarget | null): boolean =>
		target instanceof Element && (getEditor()?.contains(target) === true || target.closest(OVERLAY_SELECTOR) !== null)

	useSafeLayoutEffect(() => {
		pendingFocus.current = null
		if (!session) return
		// The initial edit transition requests focus. A virtual remount does not change session.
		const focus = () => {
			const editor = editorIn(getRoot())
			if (!editor) return
			mountedEdits.set(table.store, session)
			const active = document.activeElement
			if (active === editor || !editor.contains(active))
				editor.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus({ preventScroll: true })
		}
		focus()
		// Collection-based kits may attach the editor or transfer focus to its cell in a later pass.
		const frame = requestAnimationFrame(focus)
		return () => {
			cancelAnimationFrame(frame)
		}
	}, [session, getRoot, table])

	const data = table.options.data
	const columns = table.options.columns
	const previousInputs = useRef({ data, columns })
	useSafeLayoutEffect(() => {
		const previous = previousInputs.current
		previousInputs.current = { data, columns }
		if (activeEdit && (previous.data !== data || previous.columns !== columns)) table.editing.cancelValidation()
	}, [activeEdit, data, columns, table])

	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- creating is an optional runtime feature.
	const creatingSession = useDataGridState((state) => (canCompose ? state.creating?.initialValues : undefined))
	useSafeLayoutEffect(() => {
		setComposition((held) => (held?.rowId === null ? held : null))
	}, [setComposition, activeEdit, canCompose])
	useSafeLayoutEffect(() => {
		setComposition((held) => (held?.rowId === null ? null : held))
	}, [setComposition, creatingSession, canCompose])

	useSafeLayoutEffect(() => {
		const root = getRoot()
		if (!composition || !root || typeof MutationObserver === 'undefined') return
		// Native composition ends with its input if a model mutation removes the anchor.
		const observer = new MutationObserver(() => {
			if (!composition.input.isConnected) setComposition((held) => (held === composition ? null : held))
		})
		observer.observe(root, { childList: true, subtree: true })
		return () => {
			observer.disconnect()
		}
	}, [composition, getRoot, setComposition])

	useGridEventListener(
		'keydown',
		(event) => {
			if (event.key !== 'Enter' && event.key !== 'Escape') return
			if (event.defaultPrevented || event.isComposing || composition) return
			const target = event.target === document ? document.activeElement : event.target
			if (!editorKeyEvents.has(event) && (!(target instanceof Node) || !getEditor()?.contains(target))) return
			event.preventDefault()
			if (event.key === 'Enter') {
				void table.editing.commitCell()
			} else {
				table.editing.cancel()
			}
		},
		{ enabled },
	)

	const leave = (event: Event): void => {
		const target = event.target
		if (!(target instanceof Element) || !target.isConnected || isInside(target) || composition) return
		const root = getRoot()
		if (event.type === 'focusin') {
			if (target === root || target === document.body || target.hasAttribute('data-scrollport')) return
			const pointerTarget = pendingFocus.current?.target
			pendingFocus.current = null
			if (pointerTarget instanceof Element && (pointerTarget.contains(target) || target.contains(pointerTarget))) return
			// A collection can transfer focus during eviction. Without pointer intent, keep the
			// session when that move stays inside the same grid.
			if (!getEditor() && root?.contains(target)) return
		} else {
			if (hitsScrollbar(event, target)) return
			pendingFocus.current = event
			setTimeout(() => {
				if (pendingFocus.current === event) pendingFocus.current = null
			}, 0)
		}
		if (mountedEdits.get(table.store) === session || getEditor()) void table.editing.commitCell()
	}
	const outside = { enabled, capture: true, outside: true }
	useGridEventListener('pointerdown', leave, outside)
	useGridEventListener('focusin', leave, outside)
	useGridEventListener(
		'compositionstart',
		(event) => {
			if (!(event.target instanceof Element)) return
			const editor = event.target.closest('[data-grid-editor]')
			if (!editor) return
			const columnId = editor.closest('[data-column-id]')?.getAttribute('data-column-id')
			if (columnId == null) return
			const rowId = editor.closest('[data-row-id]')?.getAttribute('data-row-id') ?? null
			setComposition({ rowId, columnId, input: event.target })
		},
		{ enabled: canCompose, capture: true },
	)
	useGridEventListener(
		'compositionend',
		() => {
			setComposition(null)
		},
		{ enabled: canCompose, capture: true },
	)

	return null
}

/** Leave passive scroll focused in the grid if it removed the active input. */
export function useEvictedEditorFocus(enabled: boolean, store: object, session: object): void {
	const getRoot = useGridEventRoot()
	useSafeLayoutEffect(() => {
		if (!enabled) return
		mountedEdits.set(store, session)
		const root = getRoot()
		const editor = editorIn(root)
		if (!(root instanceof HTMLElement) || !editor) return
		return () => {
			if (!editor.contains(document.activeElement)) return
			queueMicrotask(() => {
				if (root.isConnected && !editor.isConnected && document.activeElement === document.body)
					root.focus({ preventScroll: true })
			})
		}
	}, [enabled, getRoot, store, session])
}
