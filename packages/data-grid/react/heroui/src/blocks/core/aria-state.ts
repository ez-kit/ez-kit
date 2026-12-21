import { useIsomorphicLayoutEffect } from '../../hooks/use-isomorphic-layout-effect'

import type { RefObject } from 'react'

/**
 * The ARIA state attributes the shared layer writes, and React Aria drops.
 *
 * `@ez-kit/data-grid-react` authors `aria-sort`, `aria-selected`, `aria-expanded`,
 * `aria-rowcount`, `aria-rowindex`, `aria-busy` and `aria-multiselectable` for every kit — see
 * `data-grid/aria-state.ts` there. None of them reaches the DOM in this kit: React Aria builds
 * its own DOM prop bag with `filterDOMProps`, which lets `data-*` through (which is why
 * `data-slot` and `data-column-id` survive) and keeps only `aria-label`, `aria-labelledby`,
 * `aria-describedby` and `aria-details` of the aria family. Everything else is discarded before
 * the element exists.
 *
 * So the value travels as `data-aria-*`, which React Aria does forward, and {@link useAriaStateMirror}
 * copies it onto the real attribute. Two passes, because the two halves are driven by different
 * renders: the observer catches a row re-rendering on its own, which an effect on the table would
 * sleep through.
 */
const MIRRORED = [
	'sort',
	'selected',
	'expanded',
	'rowcount',
	'rowindex',
	'colcount',
	'colindex',
	'busy',
	'multiselectable',
] as const

const ARIA_NAMES = MIRRORED.map((name) => `aria-${name}`)
const DATA_NAMES = ARIA_NAMES.map((name) => `data-${name}`)
const CARRIER_SELECTOR = DATA_NAMES.map((name) => `[${name}]`).join(', ')

/**
 * Rewrites the ARIA state props of an incoming prop bag as `data-aria-*`, leaving everything else
 * — including the aria attributes React Aria does forward — untouched.
 */
export function asAriaStateCarrier(props: object): Record<string, unknown> {
	const source = props as Record<string, unknown>
	if (!ARIA_NAMES.some((name) => Object.hasOwn(source, name))) return source
	const carried: Record<string, unknown> = Object.fromEntries(
		Object.entries(source).filter(([name]) => !ARIA_NAMES.includes(name)),
	)

	for (const name of MIRRORED) {
		const value = source[`aria-${name}`]
		if (value !== undefined && value !== null) carried[`data-aria-${name}`] = String(value)
	}

	return carried
}

function syncAttribute(element: Element, attribute: string, carrierChanged: boolean): void {
	const value = element.getAttribute(`data-${attribute}`)
	if (value === element.getAttribute(attribute)) return
	if (value !== null) element.setAttribute(attribute, value)
	else if (carrierChanged) element.removeAttribute(attribute)
}

function applyTo(element: Element): void {
	for (const attribute of ARIA_NAMES) syncAttribute(element, attribute, false)
}

function syncSubtree(root: Element): void {
	if (root.matches(CARRIER_SELECTOR)) applyTo(root)
	root.querySelectorAll(CARRIER_SELECTOR).forEach(applyTo)
}

/**
 * Keeps every `data-aria-*` carrier under `ref` mirrored onto its real ARIA attribute.
 *
 * Mounted once, on the `<table>`. `apps/docs/e2e/packages/data-grid/a11y/state-semantics.spec.ts`
 * asserts the result in a browser for both kits, so the day React Aria stops filtering these — or
 * starts authoring one itself — the spec says so rather than this quietly fighting it.
 */
export function useAriaStateMirror<T extends HTMLElement>(ref: RefObject<T | null>, collection: boolean): void {
	useIsomorphicLayoutEffect(() => {
		const root = ref.current
		if (root === null || !collection) return

		syncSubtree(root)

		const observer = new MutationObserver((records) => {
			for (const record of records) {
				const name = record.attributeName
				if (name !== null && record.target instanceof Element) {
					const carrierChanged = name.startsWith('data-')
					syncAttribute(record.target, carrierChanged ? name.slice(5) : name, carrierChanged)
				}
				record.addedNodes.forEach((node) => {
					if (node instanceof Element) syncSubtree(node)
				})
			}
		})
		// React Aria writes window-local indices itself on column registration changes,
		// including when the corresponding logical index did not change.
		observer.observe(root, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: [...DATA_NAMES, ...ARIA_NAMES],
		})

		return () => {
			observer.disconnect()
		}
	}, [collection, ref])
}
