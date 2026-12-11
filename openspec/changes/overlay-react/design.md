# Overlay API and architecture

Status: agreed direction recorded for implementation planning, not implemented.
Date: 2026-12-08.

## Decision status

The public behavior below is the consolidated contract. Details explicitly listed as validation gates are not verified implementation claims. All code blocks are proposed declarations or examples.

Durable decisions D1-D5 must become ADRs, with short linked rules in AGENTS.md, before the eventual implementation change is archived. This specification-only change does not declare the feature shipped or modify existing ADRs.

## D1 — Scoped Zustand foundation (Durable)

Use `@ez-kit/zu-store.createContextStore(createOverlayStore)` and Zustand. Do not write another subscription wrapper around useSyncExternalStore. The generated Provider owns a separate store; useStore is subscription-free, while useSelector subscribes to selected state.

The app-level `StoreProvider`, cached stores, persistence and history are not required. The overlay facade does not expose raw setState or forward the store provider's controlled value/address surface.

Conceptual composition:

```text
OverlayProvider
  generated zu-store Provider
    lifecycle owner
    children
    OverlayHost: subscribes to stable ordered IDs
      OverlayEntry: subscribes to its record
        current-instance context
        render callback or defined view
          Modal/Sheet adapter
```

Zustand owns membership, order, phase and data. Unchanged records and ID arrays retain their references. Commands are stable and obtained without subscribing callers. Private per-store resources hold promise resolvers, timers and focus references, not a second mirror of lifecycle state. Cleanup releases these resources, callbacks and user data.

One open call creates one new ID and instance, including repeated calls with the same definition. No replacement or singleton-per-definition behavior. Multiple windows are independent; opening from another window does not create ownership. Closing one does not close another. Adapters and UI kits coordinate actual modal layers, focus traps and topmost Escape handling; no generic public isTop flag is promised.

## D2 — Typed definitions and inline opening (Durable)

Consumer exports include OverlayProvider, useOverlay, defineOverlay and useOverlayControls. Calling useOverlayControls with a definition infers its result type and checks that the current instance was opened from that exact definition. The zero-argument overload exposes lifecycle controls and a resolver at the unknown result boundary. Direct component opening infers props from the React component and exposes an unknown result value.

Declaration contract (opaque branding is illustrative, not implementation):

```ts
import type { ComponentType, ReactNode } from 'react'

type CloseReason = 'cancel' | 'escape' | 'outside' | 'programmatic'

type OverlayResult<Result> =
	| { status: 'resolved'; value: Result }
	| {
			status: 'dismissed'
			reason: CloseReason | 'provider-unmounted' | 'render-error'
	  }

type ReturnFocus = () => HTMLElement | null

type OpenOptions = {
	returnFocus?: ReturnFocus
	exitTimeoutMs?: number
}

type OverlayProviderProps = {
	children?: ReactNode
	returnFocus?: ReturnFocus
}

type OverlayControls<Result> = {
	isOpen: boolean
	close(reason?: CloseReason): void
	resolve(value: Result): void
	onExited(): void
}

type OverlayAdapterControls = {
	isOpen: boolean
	close(reason?: CloseReason): void
	onExited(): void
}

type Patch<Data> = Partial<Data> | ((previous: Readonly<Data>) => Partial<Data>)

type OverlaySession<Result> = {
	readonly id: string
	close(reason?: CloseReason): void
	readonly result: Promise<OverlayResult<Result>>
	readonly closed: Promise<void>
}

type OverlayHandle<Data, Result> = OverlaySession<Result> & {
	update(patch: Patch<Data>): void
}

declare const definitionBrand: unique symbol
type OverlayDefinition<Props extends object, Result> = {
	readonly [definitionBrand]: {
		props: (value: Props) => Props
		result: (value: Result) => Result
	}
}

declare function defineOverlay<Props extends object, Result = void>(
	render: (props: Readonly<Props>, controls: OverlayControls<Result>) => ReactNode,
): OverlayDefinition<Props, Result>

type InlineOptions<Data extends object, Result> = OpenOptions & {
	data: Data
	render(controls: OverlayControls<Result> & { data: Readonly<Data> }): ReactNode
}

type OverlayApi = {
	open<Props extends object, Result>(
		definition: OverlayDefinition<Props, Result>,
		props: Props,
		options?: OpenOptions,
	): OverlayHandle<Props, Result>

	open<Props extends object>(
		component: ComponentType<Props>,
		props: NoInfer<Props>,
		options?: OpenOptions,
	): OverlayHandle<Props, unknown>

	open<Result = void>(render: (controls: OverlayControls<Result>) => ReactNode): OverlaySession<Result>

	open<Result = void>(
		options: OpenOptions & { render: (controls: OverlayControls<Result>) => ReactNode },
	): OverlaySession<Result>

	open<Data extends object, Result = void>(options: InlineOptions<Data, Result>): OverlayHandle<Data, Result>

	closeAll(reason?: CloseReason): void
}
```

The definition is an opaque branded descriptor, not a callable component, so overload selection is unambiguous. It neither creates a store nor registers a global modal. Runtime branding and type variance must be checked with type tests; callers must not be able to widen a definition's required props or result through inference from other arguments.

The second argument to a component open is its props. Inline render callbacks with lifecycle options use the object form. All render callbacks are pure JSX factories. They may execute repeatedly. Hooks belong in components returned by these factories, not in the callbacks themselves. Define reusable descriptors at module scope.

The callback-only overload deliberately returns a session without update: it has no explicit updateable data. Use the object overload when an inline overlay needs update. Captured values are opening-time closures, not live subscriptions. This avoids an untyped update API for arbitrary JSX.

Update shallow-merges a patch, including the result of a functional updater, into current data. The updater is evaluated against current data in command order. Renderer, definition, ID, promises, React key and lifecycle fields cannot be changed through update. No deep merge. Updates after closing are no-ops; an updater is not invoked for a closed record. Application code determines whether a data change requires resetting a form. Opening a new instance is the default for editing a different entity.

Close defaults to programmatic. It is an imperative command, not a vetoable request. Dirty-form checks and async save/error behavior happen before close/resolve in the application component. Adapter-originated dismissal reports escape/outside only when the kit actually identifies the cause; otherwise use the generic default rather than guessing.

closeAll targets the instances owned by the nearest provider that exist when the command begins, closing them topmost first. Nested providers are separate scopes. Newly opened instances are not retroactively included.

Missing provider is a descriptive programming error. Opening during server rendering or React render is unsupported. Opening after permanent provider disposal fails immediately rather than returning a pending promise. Handle operations after removal are safe no-ops.

## D3 — Result, close and removal (Durable)

State machine: open -> closing -> removed.

resolve(value) atomically fixes the result and moves to closing. close(reason) fixes dismissal and moves to closing. First completion wins, before listeners can re-enter; a kit's subsequent onOpenChange(false) must not override a resolved value.

result completes at logical close. closed completes after the host has committed removal, not merely when an ID is removed from an array. It does not promise that application network work, browser paint or delayed native focus restoration has finished.

onExited acknowledges exit only for a closing instance. Early calls while open, duplicates and stale calls are ignored. Close before the first host commit removes the record without waiting for nonexistent animation. Ordinary open results may remain pending while the user is still deciding; no closed/disposed operation may remain pending.

Provider disposal immediately settles every unresolved result as provider-unmounted, removes records and settles closed without exit animation. It preserves any result already chosen. Genuine disposal must be distinguished from React Strict Mode effect/ref replay; do not irreversibly dispose on every effect cleanup. Requests originating from committed child effects must not be dropped because host subscriptions attach later.

A render error settles an unresolved result as render-error and releases the failed instance; the original error must still reach a React error boundary/reporting path. The result discriminant is not an excuse to swallow errors. If the enclosing boundary unmounts the provider, remaining instances follow provider disposal semantics. Event-handler and network errors remain application responsibilities.

Public destroy/remove/reopen and a thenable handle are excluded. Use await handle.result or await handle.closed explicitly.

## D4 — UI adapters own presence and accessibility (Durable)

Support shadcn/Radix and HeroUI modal and sheet/drawer presentations. No popover support and no parentId. The manager does not author portal markup, visual styling, ARIA, focus traps, scroll locks or CSS durations.

Each kit supplies hooks that read current-instance controls and return lifecycle props for its native components. Applications own the JSX and can pass additional refs and native open-change handlers to the hook for composition. Business wiring such as onSaved=resolve is made once in the overlay definition. A form may remain independent of the manager.

Modal and sheet adapters share the headless lifecycle contract. Compose HeroUI Drawer for the sheet and use Radix Dialog for both shadcn presentations. Placement remains an application prop on the native components.

### Presence completion

Keep the adapter mounted with isOpen=false; let the kit retain its DOM during exit. Observe actual backdrop and content nodes through stable callback refs. Finish only after every relevant part has disappeared and the instance is still closing.

The internal helper tentatively called usePresenceExit is an implementation design, not an already available export. It must handle ref detach/reattach, Strict Mode, zero-duration/reduced-motion exits, unequal backdrop/content durations, early close, cancellation and old callbacks. Recheck nodes after the commit rather than treating one ref(null) as final removal. Clear all scheduled work at permanent disposal. Do not monitor arbitrary child animations or use a bubbled animationend as the sole completion signal.

A finite fallback bounds cleanup when an adapter fails to report completion. Timing precedence is explicit per-open override, then the adapter default; a raw renderer with no adapter or override removes without animation waiting. Adapters register their exit policy before close can use it; this capability remains internal until its implementation is validated. Built-in adapters must set a finite positive bound chosen for their supported transitions. An explicit zero skips waiting. Invalid/negative/infinite values are rejected. The watchdog starts on logical close, not on open, and issues a development diagnostic if it had to force removal. Forced removal settles closed only after actual removal. It does not overwrite result.

### shadcn/Radix

Radix Presence owns exit retention. The current vendored DialogContent creates its backdrop internally, so it cannot expose both lifecycle refs without additional composition. Spread the lifecycle props onto separate Radix overlay and content primitives or app components that expose equivalent refs. The app supplies shadcn styling and positioning for its chosen presentation.

Use Content.onCloseAutoFocus to prevent the default Trigger-based restoration for managed windows without a Dialog.Trigger. The adapter's shared focus helper restores to a valid target at a safe time. Escape/outside handlers may annotate dismissal when reliable, without defeating the primitive's event handling.

### HeroUI

Use Modal.Backdrop(isOpen, onOpenChange), Modal.Container and Modal.Dialog. Observe backdrop and container refs. HeroUI/React Aria own presence and focus scope. Preserve their retention; do not replace it with a guessed timer.

In the inspected react-aria-components 1.22.1, onExit announces the START of exit and may return an animation promise. It is not onExited. That version's ModalOverlayProps does not expose the newer restoreFocus option observed in upstream main. Do not write adapters against a newer API without updating and validating supported dependency versions.

The inspected HeroUI upstream also has its own exit hold. Recheck the exact installed version before implementation. This spec requires the observable behavior, not reliance on an unexported upstream helper.

### Adapter packaging

The headless root must not import either kit or styling. Publish kit-specific lifecycle hooks at @ez-kit/overlay-react/adapters/heroui and @ez-kit/overlay-react/adapters/shadcn. Declare @heroui/react, radix-ui, and vaul as optional peers so a headless installation can omit all kits. Ship ready-to-use wrappers for HeroUI Modal, AlertDialog, and Drawer, and for shadcn Dialog, AlertDialog, Sheet, and Vaul Drawer. Custom adapters can use the lifecycle hooks subpath. The public adapter API supplies lifecycle props. Style, size and placement props belong to native kit components. Tentative internal helper names are not public API commitments.

## D5 — Focus and context are explicit (Durable)

Record the opener from its ownerDocument when open is called on the client. A per-open returnFocus getter chooses a preferred target at restoration time (useful when virtualization recreates a row). If it is absent or invalid, try the captured opener, then the provider returnFocus fallback. A fallback heading can use tabIndex=-1. Validate connectedness, focusability, hidden/disabled/inert state and the applicable modal scope.

Do not force focus outside another active modal or overwrite a meaningful focus move made by the user. For closeAll/provider teardown, suppress competing per-window restorations and coordinate one valid final target if any remains. Focus cooperation is not parent-child ownership and introduces no parentId. Behavior across independent modal providers and kit stacks requires browser tests.

For Radix, use its close autofocus interception. For HeroUI, allow native React Aria restoration first, then use a guarded fallback only when focus is lost. No concurrent unconditional focus calls. The exact native-cleanup scheduling and how a preferred getter is honored are validation gates for the supported version. Do not claim that an arbitrary timeout solves them. A newer supported native focus-target API may replace the fallback bridge after verification.

Dialogs receive React context at the host's position under OverlayProvider, not at the open call site. Put theme, query, localization and kit-selection providers above OverlayProvider. A portal preserves this React ancestry. Use a smaller nested provider when a window needs a smaller context scope. Caller unmount, including virtualization, does not dispose its windows.

## Usage

These examples refer to application shells/forms; they are not new framework props.

### Reusable window shared by both kits

```tsx
type EditProps = { itemId: string; title: string }

const EditItemModal = defineOverlay<EditProps, Item>(({ itemId, title }, { resolve, close }) => (
	<OverlayModal title={title}>
		<EditItemForm
			itemId={itemId}
			onSaved={resolve}
			onCancel={() => close('cancel')}
		/>
	</OverlayModal>
))

function OverlayModal(props: ModalShellProps) {
	const kit = useUiKit()
	return kit === 'heroui' ? <HeroOverlayModal {...props} /> : <ShadcnOverlayModal {...props} />
}

// The provider selecting the UI kit is above OverlayProvider.
const overlay = useOverlay()
const editor = overlay.open(
	EditItemModal,
	{
		itemId: item.id,
		title: 'Edit item',
	},
	{
		returnFocus: () => findEditButton(item.id) ?? listHeadingRef.current,
	},
)

editor.update({ title: 'Edit warehouse item' })
editor.update((previous) => ({ title: previous.title + ' — updated' }))

const result = await editor.result
if (result.status === 'resolved') selectItem(result.value.id)

// Alternative programmatic path, while still open:
// editor.close()
```

Replacing OverlayModal with OverlaySheet uses the same definition/control contract. Form validation, loading and network errors stay in EditItemForm; onSaved fires only after successful save. update preserves form state; it does not reset it merely because itemId changed.

### Inline confirmation

```tsx
const confirmation = overlay.open<boolean>(({ resolve, close }) => (
	<OverlayModal title='Delete item?'>
		<p>Delete {item.name}?</p>
		<button onClick={() => close('cancel')}>Cancel</button>
		<button onClick={() => resolve(true)}>Delete</button>
	</OverlayModal>
))

const answer = await confirmation.result
if (answer.status === 'resolved' && answer.value) {
	await confirmation.closed
	await deleteItem(item.id)
}
```

If deletion removes the focused row, the application must choose the next focus target after the data change; waiting for closed alone cannot solve that.

### Inline data and update

```tsx
const details = overlay.open({
	data: { title: 'Details', message: 'Loading…' },
	render: ({ data }) => (
		<OverlayModal title={data.title}>
			<p>{data.message}</p>
		</OverlayModal>
	),
})
details.update({ message: 'Loaded' })
details.close()
await details.closed
```

## Compatibility

Headless package: ESM, tsup declarations, strict TypeScript and sideEffects=false, no top-level DOM access, preserved use-client boundary. Use @ez-kit/zu-store as a workspace dependency and declare directly imported Zustand according to its supported peer range. Measure tree-shaking and size; exclude own dependencies from size-limit as required by AGENTS.md.

Target React 18 and 19 for the headless package with the repo's React 18 test harness. Do not inherit that promise into HeroUI v3: the inspected kit requires React 19. Validate each adapter's actual peer matrix separately. Provider/store creation is request-local and side-effect-free on the server. Server snapshot and initial hydration contain no imperative windows. No global mutable active store and no DOM reads during SSR.

## Alternatives and evidence

- Local state/shared dialog: fewer abstractions for one screen; remains supported.
- Sonner: useful command/store/host split. Do not copy its global singleton, history, event-replay projections or toast.promise semantics into modal result handling.
- nice-modal-react: useful create/useModal/adapter split. Our definitions carry props AND result types, calls create independent instances, and all teardown paths settle results.
- Ant Design: useful returned update/destroy handle and contextHolder/App composition. Our close is explicit, handles are not thenable, and adapters are not tied to confirmation buttons.
- Custom external store wrapper: rejected in favor of existing zu-store.
- Universal overlay manager including popovers and parentId: explicitly excluded.

Repository references: AGENTS.md, ADR 0021 (feature-framework naming), ADR 0002 (immutable shadcn primitives), packages/zu-store/src/create-context-store/index.tsx, and existing shared modal hosts in data-grid. No existing ADR is superseded.

Upstream references:

- https://github.com/emilkowalski/sonner/blob/main/src/state.ts
- https://github.com/eBay/nice-modal-react/blob/main/src/index.tsx
- https://github.com/ant-design/ant-design/blob/master/components/modal/useModal/index.tsx
- https://github.com/heroui-inc/heroui/blob/v3/packages/react/src/components/modal/modal.tsx
- https://github.com/adobe/react-spectrum/blob/react-aria-components%401.22.1/packages/react-aria-components/src/Modal.tsx

Upstream branch links describe inspected designs, not pinned dependency guarantees.

## Validation gates before implementation can claim support

1. Confirm installed kit versions and callback-ref forwarding for both presence parts.
2. Prove native exit completion for modal and sheet, including different durations and reduced motion.
3. Prove HeroUI focus fallback timing and preferred target behavior without racing native restoration.
4. Prove Strict Mode cleanup/replay and provider disposal, including immediate child-effect opens.
5. Type-test all open overloads, definition props/result invariance and unsupported lifecycle updates.
6. Settle adapter packaging and sheet primitives without importing private data-grid paths.
7. Do not present helper sketches as a working adapter until browser tests pass.
