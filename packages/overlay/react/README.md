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

`result` settles when an outcome is chosen. `closed` settles after React commits removal. Use `defineOverlay<Props, Result>` for reusable definitions and put hooks in the components returned by the render callback. Use `update` on component, definition and inline-data handles to shallow-merge data without remounting the window.

Open an application component with `overlay.open(ConfirmDialogView, { name: 'Draft' })`. Inside the component, call `useOverlayControls()` for `close` and `resolve`. The caller gets an `unknown` resolved value and can narrow it after checking the result status.

For a shared result type, call `useOverlayControls(definition)` for that instance's `close` and typed `resolve`. The definition passed to the hook must match the one used to open the current session. Inline render callbacks receive their typed controls as an argument. Use `open({ render, ...options })` for an inline callback with open options.

## UI kit adapters

The root import works with React and Zustand. The same package provides lifecycle props for optional UI kits. Applications compose the kit's native components and supply their own layout and styling.

| Import                                  | Hooks                                           | UI kit                         |
| --------------------------------------- | ----------------------------------------------- | ------------------------------ |
| `@ez-kit/overlay-react/adapters/heroui` | `useOverlayModalProps`, `useOverlayDrawerProps` | HeroUI 3.2 on React 19         |
| `@ez-kit/overlay-react/adapters/shadcn` | `useOverlayDialogProps`                         | Radix Dialog on React 18 or 19 |

Pass app-owned refs and open-change handlers to the hook so it can combine them with its lifecycle tracking. Spread the returned props onto the matching native parts. See the complete [HeroUI](https://ez-kit-docs.vercel.app/docs/overlay-react#heroui-modal) and [shadcn](https://ez-kit-docs.vercel.app/docs/overlay-react#shadcn-dialog) examples.
