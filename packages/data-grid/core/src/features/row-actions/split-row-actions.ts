import { warnOnce } from '../../utils/warn-once'

import { ACTION_BUTTON_SIZE, RowActionsPlacement } from './row-actions'

import type { RowActionItem } from './row-actions'

const IS_DEV = process.env.NODE_ENV !== 'production'

/**
 * Splits `rowActions.actions` into the two containers a cell has.
 *
 * An entry defaults to the menu whatever `columnPlacement` is, so inline is always an explicit
 * opt-in — see `RowActionItem`. Under a column collapsed to one menu there is no cell to put a
 * button in, so an entry that asked for one falls back to the menu and says so in development.
 */
export function splitRowActions<Node, Entry>(
	items: readonly RowActionItem<Node>[],
	columnPlacement: RowActionsPlacement,
	map: (item: RowActionItem<Node>) => Entry,
) {
	const inline: Entry[] = []
	const menu: Entry[] = []
	const inlineWidths: number[] = []

	for (const item of items) {
		const built = map(item)
		if (item.placement !== RowActionsPlacement.Inline) {
			menu.push(built)
			continue
		}
		if (columnPlacement === RowActionsPlacement.Menu) {
			if (IS_DEV) {
				warnOnce(
					`[data-grid] Row action "${item.id}" asks for \`placement: '${RowActionsPlacement.Inline}'\`, but ` +
						`\`rowActions.placement\` is '${RowActionsPlacement.Menu}', so the column has no cell to put a ` +
						`button in. The entry is rendered in the menu instead.`,
				)
			}
			menu.push(built)
			continue
		}
		inline.push(built)
		inlineWidths.push(resolveInlineWidth(item))
	}

	return { inline, menu, inlineWidths }
}

/**
 * How much room one inline entry takes: an icon button's width for an entry the kit draws, and
 * the declared `width` for one that brought its own markup — the grid cannot measure what it
 * did not draw, so an undeclared one is budgeted as a single button and reported.
 */
function resolveInlineWidth<Node>(item: RowActionItem<Node>): number {
	if (!('component' in item)) return ACTION_BUTTON_SIZE
	// Narrowed by hand: `width` lives on the inline slot branch only, and both slot branches
	// are still in play here — the entry reached this layer through `table.options`.
	const width = 'width' in item ? item.width : undefined
	if (typeof width === 'number') return width
	if (IS_DEV) {
		warnOnce(
			`[data-grid] Inline row action "${item.id}" renders its own \`component\`, whose width the grid ` +
				`cannot know. It is budgeted as one ${String(ACTION_BUTTON_SIZE)}px button — declare \`width\` on ` +
				`the entry so the actions column can be sized against it.`,
		)
	}
	return ACTION_BUTTON_SIZE
}
