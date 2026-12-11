# @ez-kit/overlay-react

Provider-scoped dialog and sheet sessions for React 18 and 19. Use local component state for a simple dialog with one opener. Use an overlay provider when several callers share a dialog or when the opener can unmount while a window is active.

Place `OverlayProvider` under the application contexts its windows need. Call `useOverlay()` to open a component directly with its props, a reusable definition, an inline render callback, or an inline object with updateable data.

```tsx
// ConfirmDialog is an application component composed from your UI kit.
const confirmation = overlay.open<boolean>(({ resolve, close }) => (
	<ConfirmDialog title='Delete item?'>
		<button onClick={() => close('cancel')}>Cancel</button>
		<button onClick={() => resolve(true)}>Delete</button>
	</ConfirmDialog>
))

const answer = await confirmation.result
await confirmation.closed
```

`result` settles when an outcome is chosen. `closed` settles after React commits removal. Use `defineOverlay<Props, Result>` for reusable definitions and put hooks in the components returned by the render callback. Use `session.update()` on component and definition handles to merge a shallow props patch into the open window while preserving its local state.

Open an application component with `overlay.open(ConfirmDialogView, { name: 'Draft' })`. Inside the component, call `useOverlayControls()` for `close` and `resolve`. The resolved value defaults to `unknown`. Use `overlay.open<Props, Result>(Component, props)` to declare the caller's expected result type. This type has no effect on the component's `useOverlayControls()`.

```tsx
const session = overlay.open(({ message }: { message: string }) => <DetailsDialog message={message} />, {
	message: 'Loading…',
})
session.update({ message: 'Inventory loaded' })
```

For a shared result type, call `useOverlayControls(definition)` for that instance's `close` and typed `resolve`. The definition passed to the hook must match the one used to open the current session. Inline render callbacks receive their typed controls as an argument. Use `open({ render, ...options })` for an inline callback with open options.

## UI kit adapters

| Import                                  | Ready-to-use components                    | Primitives                       |
| --------------------------------------- | ------------------------------------------ | -------------------------------- |
| `@ez-kit/overlay-react/adapters/heroui` | `Modal`, `AlertDialog`, `Drawer`           | HeroUI 3.2 on React 19           |
| `@ez-kit/overlay-react/adapters/shadcn` | `Dialog`, `AlertDialog`, `Sheet`, `Drawer` | Radix and Vaul on React 18 or 19 |

Render these components directly in an `overlay.open` callback. They manage visibility and exit refs and leave the dialog body and actions to your app. With HeroUI, compose `Modal.Backdrop`, `Modal.Container` and `Modal.Dialog` explicitly. `AlertDialog` follows the same structure and `Drawer` uses `Drawer.Content` in place of a container. Set options on their native parts, for example `<Modal.Container size="sm">`. For shadcn, import `@ez-kit/overlay-react/adapters/shadcn/styles.css` once.

Use `@ez-kit/overlay-react/adapters/hooks` to connect your own modal primitive. See the [HeroUI](https://ez-kit-docs.vercel.app/docs/overlay-react/heroui), [shadcn](https://ez-kit-docs.vercel.app/docs/overlay-react/shadcn), and [custom kit](https://ez-kit-docs.vercel.app/docs/overlay-react/custom-kit) guides for complete examples.
