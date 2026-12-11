# Overlay React requirements

These are proposed requirements for the future implementation. This change contains documentation only.

## ADDED Requirements

### Requirement: Provider-scoped zu-store ownership

The package SHALL use createContextStore from @ez-kit/zu-store as its state and subscription foundation. Each OverlayProvider SHALL own an independent store and internal host. Public commands SHALL NOT expose raw store mutation.

#### Scenario: Independent providers

- **WHEN** an overlay is opened under one of two providers
- **THEN** only that provider renders and owns it
- **AND** closing all windows in the other provider does not affect it.

#### Scenario: Subscription isolation

- **WHEN** an overlay opens, updates or closes
- **THEN** those store writes do not by themselves rerender components that only call useOverlay
- **AND** updating one record preserves unrelated records and their selected values.

#### Scenario: Late host subscription

- **WHEN** a committed child effect opens a window before the host attaches its subscription
- **THEN** the host reads the current store state and renders the window without losing the command.

### Requirement: Typed reusable and inline opening

The API SHALL support open(component, props, options?), open(definition, props, options?), open(renderCallback) and open({ render, ...options }). defineOverlay SHALL return an opaque definition linking props and result types. Render callbacks SHALL be pure JSX factories without hooks.

#### Scenario: Direct React component

- **WHEN** open receives a React component and its props
- **THEN** React renders the component under the current-instance context and the handle exposes typed prop updates
- **AND** useOverlayControls supplies close and resolve without passing them through props, while the result value defaults to unknown. An explicit result type changes the caller’s handle type.

#### Scenario: Reusable definition inference

- **WHEN** a definition requires itemId and returns Item
- **THEN** open requires valid itemId props and result narrows to Item after status is resolved
- **AND** invalid props, update fields and resolve values fail type checking.

#### Scenario: Controls inferred inside the rendered window

- **WHEN** a component rendered from a definition calls useOverlayControls with that definition
- **THEN** its close and resolve commands target the current instance, and resolve accepts the definition's result type
- **AND** passing a different definition fails before the hook returns a resolver.

#### Scenario: Inline callback

- **WHEN** open<boolean> receives an inline callback
- **THEN** the callback can resolve a boolean or close without a result
- **AND** its returned session has no update method because it has no explicit updateable data.

#### Scenario: Inline React component

- **WHEN** open receives an inline React component and its initial props
- **THEN** the component receives current props and the returned handle exposes typed update.

#### Scenario: Repeated opening

- **WHEN** the same definition is opened twice
- **THEN** two independent instances, IDs and result promises are created.

### Requirement: Data updates preserve the instance

update SHALL shallow-merge an object patch or the patch returned by an updater over the current data. It SHALL preserve the definition, renderer, ID, React key and promises. It SHALL NOT change lifecycle fields or implicitly reset a form.

#### Scenario: Sequential updates

- **WHEN** successive functional updates are issued
- **THEN** each updater observes the preceding committed command's data
- **AND** the mounted form retains its local state.

#### Scenario: Update after close

- **WHEN** update is called after closing has begun
- **THEN** it does nothing and does not invoke a functional updater.

### Requirement: Exactly one result and a separate removal promise

Each instance SHALL transition open -> closing -> removed. resolve fixes a resolved value and starts closing; close fixes a dismissal and starts closing. The first terminal result SHALL win. result SHALL complete at logical close; closed SHALL complete after committed removal.

#### Scenario: Confirm followed by kit dismissal

- **WHEN** resolve(true) is followed by onOpenChange(false) and close
- **THEN** result remains resolved with true
- **AND** closing occurs once.

#### Scenario: Repeated or stale callbacks

- **WHEN** close, resolve or onExited is called repeatedly or after removal
- **THEN** no result is overwritten and no newer instance is affected
- **AND** onExited while still open does not remove the window.

#### Scenario: Programmatic close and closeAll

- **WHEN** close is called without a reason
- **THEN** it uses programmatic dismissal
- **AND** closeAll affects only the instances of its own provider present when the command began.

#### Scenario: Open window waiting for user input

- **WHEN** the window remains open and no outcome has been chosen
- **THEN** result may remain pending
- **BUT** no closed or permanently disposed instance leaves result or closed pending.

### Requirement: Permanent disposal and render errors complete pending work

Provider disposal SHALL settle outstanding results with provider-unmounted, preserve prior results, release resources and complete removal without animation. A render error SHALL settle the affected pending result with render-error while preserving normal error reporting.

#### Scenario: Virtualized caller unmount

- **WHEN** the opening row unmounts but its OverlayProvider remains
- **THEN** its window remains owned by the provider.

#### Scenario: Provider teardown

- **WHEN** a provider unmounts permanently with open and closing windows
- **THEN** pending results are cancelled and all closed promises complete
- **AND** timers, subscriptions, render closures and focus references are released.

#### Scenario: Strict Mode replay

- **WHEN** React replays effects or detaches and reattaches refs without permanent disposal
- **THEN** live windows are not falsely removed or cancelled.

#### Scenario: Failed renderer

- **WHEN** the window renderer throws
- **THEN** its unresolved result receives render-error and resources are released
- **AND** the error is surfaced through the React error-boundary/reporting path.

### Requirement: Kit adapters hide lifecycle wiring

shadcn and HeroUI SHALL expose lifecycle prop hooks for modal and sheet/drawer composition using the same headless contract. Ready-to-use wrappers SHALL attach lifecycle refs to their native surfaces. Applications SHALL own the content of each window and MAY compose native kit parts directly through the lifecycle hooks. The hooks SHALL merge app-owned refs and native open-change handlers with lifecycle handling. The headless package SHALL NOT import either kit.

#### Scenario: Shared window body

- **WHEN** the same overlay definition is rendered with either supported kit
- **THEN** its data and result contract are unchanged
- **AND** the adapter supplies controlled visibility and native exit tracking through props.

#### Scenario: Business submission

- **WHEN** a form submits asynchronously
- **THEN** the form owns pending/error handling and calls resolve only after success
- **AND** the manager does not infer a result from a generic close event.

### Requirement: Native exit completion precedes removal

Adapters SHALL preserve native presence retention and report exit only after all relevant surface parts disappear. A finite fallback SHALL prevent permanent retention if the completion signal fails. Normal animated paths SHALL NOT rely solely on a guessed fixed delay or bubbled animation event.

#### Scenario: Unequal durations

- **WHEN** backdrop and content exit at different times
- **THEN** the manager retains the instance until both are gone.

#### Scenario: No animation

- **WHEN** styles have no exit animation or reduced motion removes it
- **THEN** the adapter completes without an artificial animation delay.

#### Scenario: Exit starts versus finishes

- **WHEN** React Aria invokes onExit at the start of exit
- **THEN** the adapter does not treat it as completed removal.

#### Scenario: Missing callback and early close

- **WHEN** a completion signal is missing
- **THEN** the bounded watchdog eventually forces removal without changing the chosen result
- **AND** closing before first mount does not wait for nonexistent DOM.

### Requirement: Focus restoration cooperates with the UI kit

Adapters SHALL support captured opener, a per-open returnFocus getter and a provider fallback. Targets SHALL be evaluated when restoring. Restoration SHALL not escape another active modal or override a meaningful user focus move.

#### Scenario: Missing Radix trigger

- **WHEN** a managed Radix window closes without Dialog.Trigger
- **THEN** the adapter intercepts close autofocus and restores to a valid configured/opener/fallback target.

#### Scenario: Native HeroUI restoration

- **WHEN** React Aria restores focus successfully
- **THEN** the adapter does not issue a competing unconditional focus call
- **AND** a guarded fallback is available if focus is lost.

#### Scenario: Virtualized or deleted opener

- **WHEN** the original opener is detached, hidden, disabled or inert
- **THEN** the adapter tries a valid current getter target or fallback rather than focusing the stale node.

#### Scenario: Multiple closing windows

- **WHEN** closeAll or provider teardown removes several windows
- **THEN** restoration is coordinated so it does not bounce through disappearing windows.

### Requirement: Context, SSR and React compatibility

Windows SHALL use the host's React ancestry. The headless package SHALL support the repository's React 18/19 matrix, SSR-safe imports and isolated server requests. Adapter peer support SHALL be validated separately; HeroUI v3 SHALL NOT be described as React 18 compatible merely because the manager is.

#### Scenario: Context scope

- **WHEN** a context provider is below OverlayProvider only around the calling component
- **THEN** the host does not magically inherit it
- **AND** contexts above OverlayProvider remain available through portals.

#### Scenario: Server rendering and hydration

- **WHEN** independent requests render OverlayProvider
- **THEN** no mutable global store or DOM access is required
- **AND** empty server and initial client snapshots agree.

### Requirement: Explicit scope exclusions

The first version SHALL NOT manage popovers, tooltips or menus, expose parentId, infer parent-child ownership, replace by definition, or require manager adoption for existing local dialogs.

#### Scenario: Independent windows opened from windows

- **WHEN** a modal opens another modal
- **THEN** both are independently owned by their provider
- **AND** closing the first does not implicitly close the second.

#### Scenario: Local UI remains valid

- **WHEN** an application needs a local dialog or a popover within a managed sheet
- **THEN** it can use ordinary UI-kit composition without manager integration.
