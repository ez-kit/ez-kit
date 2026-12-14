const CELL_SELECTOR = '[role="gridcell"], [role="columnheader"]'
const FOCUSABLE_SELECTOR =
	'input, select, textarea, button, a[href], [contenteditable="true"], [tabindex]:not([tabindex="-1"])'

/** Marks the cell currently holding the grid's single tab stop. */
export const ROVING_ATTR = 'data-grid-focus'

export function navigableCells(root: HTMLElement): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(CELL_SELECTOR)).filter(
		(cell) => cell.closest('[data-slot="table"]') === root,
	)
}

export function cellOf(target: EventTarget | null): HTMLElement | null {
	return target instanceof Element ? target.closest<HTMLElement>(CELL_SELECTOR) : null
}

export function firstFocusableIn(cell: HTMLElement): HTMLElement | null {
	return cell.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
}

export function focusablesIn(cell: HTMLElement): HTMLElement[] {
	return Array.from(cell.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
}
