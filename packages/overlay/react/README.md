# @ez-kit/overlay-react

Provider-scoped dialog and sheet sessions for React 18 and 19. Use local component state for a simple dialog with one opener. Use an overlay provider when several callers share a dialog or when the opener can unmount while a window is active.

Place `OverlayProvider` under the application contexts its windows need. Call `useOverlay()` for the scoped commands and open a named or inline React view.

```tsx
// ConfirmDialog is an application component composed from your UI kit.
const confirmation = overlay.open<Record<string, never>, boolean>(({ resolve, close }) => (
	<ConfirmDialog title='Delete item?'>
		<button onClick={() => close('cancel')}>Cancel</button>
		<button onClick={() => resolve(true)}>Delete</button>
	</ConfirmDialog>
))

const answer = await confirmation.result
await confirmation.closed
```

`result` settles when an outcome is chosen. `closed` settles after React commits removal. Use `session.update()` to shallow-merge the props of an open window while preserving its local state.

`open(View, initialProps?, options?)` always renders the view as a React component. Named and inline views both receive `{ props, close, resolve }` and can use hooks. Omit the second argument to start with empty props. Pass `undefined` as the second argument to supply options without initial props.

```tsx
import type { OverlayViewProps } from '@ez-kit/overlay-react'

type ConfirmProps = { message: string }

function ConfirmDialog({ props, close, resolve }: OverlayViewProps<ConfirmProps, true>) {
	return (
		<Confirmation
			message={props.message}
			onCancel={() => close('cancel')}
			onConfirm={() => resolve(true)}
		/>
	)
}

const session = overlay.open(ConfirmDialog, { message: 'Save draft?' })
session.update({ message: 'Save updated draft?' })
```

`OverlayViewProps<Props, Result>` gives a named view typed props and a typed resolver. The result type follows the view into `session.result`. Inline views can also use `open<Props, Result>(View, props)`. Children can read the current instance through `useOverlayControls()`.

## Open from an ordinary client function

Export an instance from a client module and mount one provider for it.

```tsx
import { createOverlay, OverlayProvider } from '@ez-kit/overlay-react'

export const overlay = createOverlay()

export function App() {
	return (
		<OverlayProvider overlay={overlay}>
			<Main />
		</OverlayProvider>
	)
}
```

Other client modules can import the instance and call `overlay.open(View, props)` or `overlay.closeAll()`. Those commands require the provider to be mounted. The provider supplies the React context, state and lifecycle. Use different instances for independent providers.

## UI kit adapters

| Import                                  | Ready-to-use components                    | Primitives                       |
| --------------------------------------- | ------------------------------------------ | -------------------------------- |
| `@ez-kit/overlay-react/adapters/heroui` | `Modal`, `AlertDialog`, `Drawer`           | HeroUI 3.2 on React 19           |
| shadcn registry item                    | `Dialog`, `AlertDialog`, `Sheet`, `Drawer` | Radix and Vaul on React 18 or 19 |

Render these components directly in an `overlay.open` callback. They manage visibility and exit refs and leave the dialog body and actions to your app. With HeroUI, compose `Modal.Backdrop`, `Modal.Container` and `Modal.Dialog` explicitly. `AlertDialog` follows the same structure and `Drawer` uses `Drawer.Content` in place of a container. Set options on their native parts, for example `<Modal.Container size="sm">`. The shadcn registry copies its wrappers and styles into your app. It installs this package as the runtime dependency.

```bash
npx shadcn@latest add https://ez-kit-docs.vercel.app/r/overlay-react.json
```

Import the wrappers from `@/components/overlay-react/overlay` and import `@/components/overlay-react/styles.css` once from your app entry point.

Use `@ez-kit/overlay-react/adapters/hooks` to connect your own modal primitive. See the [HeroUI](https://ez-kit-docs.vercel.app/docs/overlay-react/heroui), [shadcn](https://ez-kit-docs.vercel.app/docs/overlay-react/shadcn), and [custom kit](https://ez-kit-docs.vercel.app/docs/overlay-react/custom-kit) guides for complete examples.
