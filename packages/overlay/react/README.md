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

| Import                                  | Ready-to-use components                    | Primitives                       |
| --------------------------------------- | ------------------------------------------ | -------------------------------- |
| `@ez-kit/overlay-react/adapters/heroui` | `Modal`, `AlertDialog`, `Drawer`           | HeroUI 3.2 on React 19           |
| `@ez-kit/overlay-react/adapters/shadcn` | `Dialog`, `AlertDialog`, `Sheet`, `Drawer` | Radix and Vaul on React 18 or 19 |

Render these components directly in an `overlay.open` callback. They manage visibility and exit refs and leave the dialog body and actions to your app. For shadcn, import `@ez-kit/overlay-react/adapters/shadcn/styles.css` once.

Use `@ez-kit/overlay-react/adapters/hooks` to connect your own modal primitive. See the [HeroUI](https://ez-kit-docs.vercel.app/docs/overlay-react/heroui), [shadcn](https://ez-kit-docs.vercel.app/docs/overlay-react/shadcn), and [custom kit](https://ez-kit-docs.vercel.app/docs/overlay-react/custom-kit) guides for complete examples.
