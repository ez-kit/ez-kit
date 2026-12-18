import { splitRowActions } from '@ez-kit/data-grid-core'
import { isValidElement } from 'react'

import type { GridMenuItem } from '../menu'
import type { ActionItem, RowActionItem, RowActionsPlacement } from '@ez-kit/data-grid-core'
import type { ReactElement } from 'react'

/**
 * Namespace for the ids of consumer-supplied entries.
 *
 * `RowActionId` is the closed set of built-in affordances and stays closed; a custom
 * action named `edit` must not collide with the built-in Edit entry, whose id is what both
 * kits dispatch a selection on (heroui looks the entry up by key, shadcn keys the React
 * element on it). Prefixing keeps the two sets disjoint by construction.
 */
const CUSTOM_ACTION_PREFIX = 'custom:'

/**
 * An entry's icon as the kit's menu model accepts it.
 *
 * The config the author writes is already typed to `ReactElement` (`ReactRowActionsConfig` and
 * `SelectionBarConfig` both bind the entry's node parameter to it) — the check exists because a
 * row's items reach this layer through `table.options`, where the node type is erased back to
 * `unknown`. A named `GridMenuIcon` is deliberately *not* accepted here: that vocabulary names
 * grid affordances and belongs to the entries the grid builds itself.
 */
function toMenuIcon(icon: unknown): ReactElement | undefined {
	return isValidElement(icon) ? icon : undefined
}

/**
 * Turns one consumer {@link ActionItem} into the menu model a kit renders — namespaced id,
 * icon narrowed, nothing else touched.
 */
function toGridMenuItem(item: ActionItem<ReactElement>): GridMenuItem {
	const id = `${CUSTOM_ACTION_PREFIX}${item.id}`
	// An entry that brought its own markup keeps nothing but its id — there is no icon,
	// label or state for the kit to draw around something it does not describe.
	if ('component' in item) return { id, component: item.component }

	const icon = toMenuIcon(item.icon)
	return {
		id,
		label: item.label,
		...(icon !== undefined ? { icon } : {}),
		...(item.className !== undefined ? { className: item.className } : {}),
		...(item.disabled !== undefined ? { disabled: item.disabled } : {}),
		...(item.destructive !== undefined ? { destructive: item.destructive } : {}),
		onAction: item.onAction,
	}
}

/**
 * Builds the entries of `selection.bar.actions` — the bar draws every one of them as a button,
 * so there is nothing to place and nothing to measure.
 */
export function buildActionItems(items: ActionItem<ReactElement>[]): GridMenuItem[] {
	return items.map(toGridMenuItem)
}

/** `rowActions.actions` split by where each entry asked to go. */
export type RowActionGroups = {
	/** Entries drawn as buttons in the cell, beside the built-in edit / delete. */
	inline: GridMenuItem[]
	/** Entries drawn in the overflow menu — the default. */
	menu: GridMenuItem[]
	/** Each inline entry's width, in `inline` order — for the cell's dev-only fit check. */
	inlineWidths: number[]
}

export function splitRowActionItems(
	items: RowActionItem<ReactElement>[],
	columnPlacement: RowActionsPlacement,
): RowActionGroups {
	return splitRowActions(items, columnPlacement, toGridMenuItem)
}
