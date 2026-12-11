import { expectTypeOf } from 'vitest'

import { defineOverlay, useOverlayControls } from './index'

import type { OverlayApi, OverlayDefinition, OverlayResult } from './index'

type Props = { itemId: string; title: string }
type Item = { id: string }

export function checkOverlayTypes(overlay: OverlayApi) {
	const definition = defineOverlay<Props, Item>((props, controls) => {
		expectTypeOf(props).toEqualTypeOf<Readonly<Props>>()
		controls.resolve({ id: props.itemId })
		// @ts-expect-error Result is linked to the definition.
		controls.resolve(true)
		return null
	})
	const session = overlay.open(definition, { itemId: 'item', title: 'Edit' })
	expectTypeOf(session.result).toEqualTypeOf<Promise<OverlayResult<Item>>>()
	session.update((previous) => ({ title: previous.title + '!' }))
	// @ts-expect-error The definition fixes the props.
	overlay.open(definition, { title: 'Edit' })
	// @ts-expect-error Extra fields cannot widen the definition's props.
	overlay.open(definition, { itemId: 'item', title: 'Edit', extra: true })
	// @ts-expect-error Updates cannot set lifecycle fields.
	session.update({ isOpen: true })
	// @ts-expect-error Result is invariant.
	const widerResult: OverlayDefinition<Props, Item | boolean> = definition
	// @ts-expect-error Props are invariant.
	const narrowerProps: OverlayDefinition<Props & { extra: boolean }, Item> = definition
	expectTypeOf(widerResult).not.toEqualTypeOf(definition)
	expectTypeOf(narrowerProps).not.toEqualTypeOf(definition)

	const callback = overlay.open<boolean>(({ resolve }) => {
		resolve(true)
		return null
	})
	expectTypeOf(callback.result).toEqualTypeOf<Promise<OverlayResult<boolean>>>()
	expectTypeOf(callback).not.toHaveProperty('update')

	const removedInlineData = { data: { count: 1 }, render: () => null }
	// @ts-expect-error Opening with updateable data requires a component and props.
	overlay.open(removedInlineData)
}

const confirmation = defineOverlay<{ name: string }, true>(() => null)

export function useCheckDefinitionControls() {
	const { close, resolve } = useOverlayControls(confirmation)
	expectTypeOf(resolve).toEqualTypeOf<(value: true) => void>()
	close('cancel')
	resolve(true)
	// @ts-expect-error The definition fixes the resolution type.
	resolve(false)
}

function ConfirmDialogView(_props: { name: string }) {
	return null
}

export function checkComponentOpening(overlay: OverlayApi) {
	const session = overlay.open(ConfirmDialogView, { name: 'Draft' })
	expectTypeOf(session.result).toEqualTypeOf<Promise<OverlayResult<unknown>>>()
	session.update({ name: 'Edited' })
	// @ts-expect-error Opening a component requires its props.
	overlay.open(ConfirmDialogView, {})
	// @ts-expect-error Props must match the component.
	overlay.open(ConfirmDialogView, { name: 123 })

	const typed = overlay.open<{ name: string }, true>(ConfirmDialogView, { name: 'Draft' })
	expectTypeOf(typed.result).toEqualTypeOf<Promise<OverlayResult<true>>>()
	typed.update({ name: 'Edited again' })
	// @ts-expect-error The explicit result type does not relax prop checking.
	overlay.open<{ name: string }, true>(ConfirmDialogView, { name: 123 })

	const component = overlay.open(
		({ count }: { count: number }) => {
			expectTypeOf(count).toEqualTypeOf<number>()
			return null
		},
		{ count: 1 },
	)
	component.update({ count: 2 })
	expectTypeOf(component.result).toEqualTypeOf<Promise<OverlayResult<unknown>>>()
	// @ts-expect-error Updater fields come from the component's props.
	component.update({ count: 'two' })

	const inline = overlay.open<boolean>({
		render: ({ resolve }) => {
			resolve(true)
			return null
		},
		exitTimeoutMs: 0,
	})
	expectTypeOf(inline.result).toEqualTypeOf<Promise<OverlayResult<boolean>>>()
	expectTypeOf(inline).not.toHaveProperty('update')
}
