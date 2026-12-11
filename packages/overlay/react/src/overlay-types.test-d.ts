import { expectTypeOf } from 'vitest'

import type { OverlayApi, OverlayResult, OverlayViewProps } from './index'

type Props = { itemId: string; title: string }
type Item = { id: string }

function Editor({ props, resolve }: OverlayViewProps<Props, Item>) {
	expectTypeOf(props).toEqualTypeOf<Readonly<Props>>()
	resolve({ id: props.itemId })
	// @ts-expect-error The view contract fixes the result.
	resolve(true)
	return null
}

export function checkOverlayTypes(overlay: OverlayApi) {
	const session = overlay.open(Editor, { itemId: 'item', title: 'Edit' })
	expectTypeOf(session.result).toEqualTypeOf<Promise<OverlayResult<Item>>>()
	session.update((previous) => ({ title: previous.title + '!' }))
	// @ts-expect-error A view's required props cannot be omitted.
	overlay.open(Editor)
	// @ts-expect-error The view fixes the props.
	overlay.open(Editor, { title: 'Edit' })
	// @ts-expect-error Extra fields are not declared by the view.
	overlay.open(Editor, { itemId: 'item', title: 'Edit', extra: true })
	// @ts-expect-error Updates cannot set lifecycle fields.
	session.update({ isOpen: true })

	const inline = overlay.open<{ count: number }>(
		({ props }) => {
			expectTypeOf(props.count).toEqualTypeOf<number>()
			return null
		},
		{ count: 1 },
	)
	inline.update({ count: 2 })
	expectTypeOf(inline.result).toEqualTypeOf<Promise<OverlayResult<void>>>()
	// @ts-expect-error Updater fields come from the view props.
	inline.update({ count: 'two' })

	const noProps = overlay.open<Record<string, never>, boolean>(({ resolve }) => {
		resolve(true)
		// @ts-expect-error The explicit result type also checks resolve.
		resolve('yes')
		return null
	})
	expectTypeOf(noProps.result).toEqualTypeOf<Promise<OverlayResult<boolean>>>()
	// @ts-expect-error A view without props has no updateable fields.
	noProps.update({ name: 'Unexpected' })

	const optional = overlay.open(({ props }: OverlayViewProps<{ title?: string }>) => {
		expectTypeOf(props.title).toEqualTypeOf<string | undefined>()
		return null
	})
	optional.update({ title: 'New title' })

	const partial = overlay.open((_view: OverlayViewProps<{ title: string; description?: string }>) => null, {
		title: 'Draft',
	})
	partial.update({ description: 'Added later' })

	const removedOptions = { render: () => null, exitTimeoutMs: 0 }
	// @ts-expect-error Options are passed separately from the view.
	overlay.open(removedOptions)
}
