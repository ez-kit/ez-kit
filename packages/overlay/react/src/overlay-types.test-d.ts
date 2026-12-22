import { expectTypeOf } from 'vitest'

import type { OverlayApi, OverlayControls, OverlayProps, OverlayResult } from './index'

type Props = { itemId: string; title: string }
type Item = { id: string }

function Editor({ itemId, title, overlay }: OverlayProps<Props, Item>) {
	expectTypeOf(itemId).toEqualTypeOf<string>()
	expectTypeOf(title).toEqualTypeOf<string>()
	expectTypeOf(overlay).toEqualTypeOf<OverlayControls<Props, Item>>()
	overlay.resolve({ id: itemId })
	// @ts-expect-error The view contract fixes the result.
	overlay.resolve(true)
	return null
}

export function checkOverlayTypes(overlayApi: OverlayApi) {
	const session = overlayApi.open(Editor, { itemId: 'item', title: 'Edit' })
	expectTypeOf(session.result).toEqualTypeOf<Promise<OverlayResult<Item>>>()
	session.update((previous) => ({ title: previous.title + '!' }))
	// @ts-expect-error A view's required props cannot be omitted.
	overlayApi.open(Editor)
	// @ts-expect-error The view fixes the props.
	overlayApi.open(Editor, { title: 'Edit' })
	// @ts-expect-error Extra fields are not declared by the view.
	overlayApi.open(Editor, { itemId: 'item', title: 'Edit', extra: true })
	// @ts-expect-error Updates cannot set lifecycle fields.
	session.update({ isOpen: true })

	const inline = overlayApi.open<{ count: number }>(
		({ count, overlay }) => {
			expectTypeOf(count).toEqualTypeOf<number>()
			overlay.update((previous) => ({ count: previous.count + 1 }))
			// @ts-expect-error The current instance has numeric count props.
			overlay.update({ count: 'one' })
			return null
		},
		{ count: 1 },
	)
	inline.update({ count: 2 })
	expectTypeOf(inline.result).toEqualTypeOf<Promise<OverlayResult<void>>>()
	// @ts-expect-error Updater fields come from the view props.
	inline.update({ count: 'two' })

	const noProps = overlayApi.open<Record<string, never>, boolean>(({ overlay }) => {
		overlay.resolve(true)
		// @ts-expect-error The explicit result type also checks resolve.
		overlay.resolve('yes')
		return null
	})
	expectTypeOf(noProps.result).toEqualTypeOf<Promise<OverlayResult<boolean>>>()
	// @ts-expect-error A view without props has no updateable fields.
	noProps.update({ name: 'Unexpected' })

	const optional = overlayApi.open(({ title }: OverlayProps<{ title?: string }>) => {
		expectTypeOf(title).toEqualTypeOf<string | undefined>()
		return null
	})
	optional.update({ title: 'New title' })

	const partial = overlayApi.open((_view: OverlayProps<{ title: string; description?: string }>) => null, {
		title: 'Draft',
	})
	partial.update({ description: 'Added later' })

	const reserved = overlayApi.open<{ name: string }>(() => null, { name: 'Reserved' })
	// @ts-expect-error `overlay` is reserved for lifecycle controls.
	reserved.update({ overlay: {} })
	// @ts-expect-error `overlay` cannot be supplied as user props.
	overlayApi.open(() => null, { overlay: {} })
	const collision = { name: 'Draft', overlay: {} }
	// @ts-expect-error Even non-literal props cannot replace the controls.
	overlayApi.open<{ name: string }>(() => null, collision)
	// @ts-expect-error Functional updates cannot replace the controls.
	reserved.update(() => collision)

	const closeData = overlayApi.open<{ close: string; resolve: number }, boolean>(
		({ close, resolve, overlay }) => {
			expectTypeOf(close).toEqualTypeOf<string>()
			expectTypeOf(resolve).toEqualTypeOf<number>()
			overlay.close()
			overlay.resolve(true)
			return null
		},
		{ close: 'user data', resolve: 3 },
	)
	closeData.update({ close: 'updated', resolve: 4 })

	const removedOptions = { render: () => null, exitTimeoutMs: 0 }
	// @ts-expect-error Options are passed separately from the view.
	overlayApi.open(removedOptions)
}
