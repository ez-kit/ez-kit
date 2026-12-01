# @ez-kit/va-store

Valtio utilities for React — context-scoped proxies with Provider isolation.

## Install

```bash
pnpm add @ez-kit/va-store valtio
```

## API

### `createContextStore(factory)`

Wraps a Valtio proxy in React context. Returns `Provider`, `useSnapshot`, `useSelector`, `useStore`, `Subscribe`, and `Store`. Multiple `Provider` instances are fully independent.

Read from `useSnapshot()` for automatic property tracking, or `useSelector()` to re-render only when a selected result changes. Mutate the raw proxy from `useStore()`.

The two components mirror the two hooks: `Subscribe` is the render-prop form of `useSnapshot()` (`(snap, store)`), `Store` the render-prop form of `useStore()` — it hands over the raw proxy without subscribing, so store mutations never re-render it.

```tsx
import { type ContextStoreInit, createContextStore } from '@ez-kit/va-store'
import { proxy } from 'valtio'

const counter = createContextStore(({ defaultValue }: ContextStoreInit<{ count?: number }>) =>
  proxy({ count: defaultValue.count ?? 0 }),
)

<counter.Provider defaultValue={{ count: 10 }}>
  <MyComponent />
</counter.Provider>

// inside MyComponent:
const snap = counter.useSnapshot() // read  → snap.count
const state = counter.useStore() // write → state.count += 1
```

→ [Full docs](https://ez-kit-docs.vercel.app/docs/va-store/create-context-store)

### Selectors

```tsx
import { shallowEqual, useSelector } from '@ez-kit/va-store'

// Any Valtio proxy, including a nested proxy:
const positive = useSelector(state, s => s.count > 0)

// The proxy from the nearest counter.Provider:
const count = counter.useSelector(s => s.count)
const summary = counter.useSelector(s => ({ count: s.count }), { isEqual: shallowEqual })

<counter.Subscribe selector={s => s.count > 0}>
  {(positive, store) => <button onClick={() => { store.count++ }}>{String(positive)}</button>}
</counter.Subscribe>
```

Selectors receive a readonly snapshot and support inline functions, including closures over props.
Results use `Object.is` by default. Fresh objects and arrays are cached per snapshot; pass
`{ isEqual: shallowEqual }` to also skip equivalent results across store changes. Equal results keep
the previous reference. Selectors must be pure; write through the raw proxy instead.
`Subscribe` accepts `selector` and an optional `isEqual` prop; without `selector`, it keeps Valtio's
automatic property tracking. Parent renders can still render selector consumers.
The same `useSelector` and `Subscribe` API is available on cached stores.

### `createCachedStore(factory, options)` / `createStoreCache(options?)`

Keeps `createContextStore`-style stores alive across `Provider` unmount/remount, keyed by
`(path, name, id)`, in memory (no `localStorage`) — so table filters or pagination survive a navigation.
`createContextStore` is left untouched; this is a separate, opt-in primitive with the same surface as
[`@ez-kit/zu-store`](https://www.npmjs.com/package/@ez-kit/zu-store)'s.

```tsx
import { CacheProvider, CacheScope, createCachedStore } from '@ez-kit/va-store'
import { proxy } from 'valtio'

const usersTable = createCachedStore(({ defaultValue }) => proxy({ filter: defaultValue.filter ?? 'all' }), {
	name: 'users',
})

// once, high in the tree
<CacheProvider>
	{/* <CacheScope> namespaces by location so two pages never collide on the same id */}
	<CacheScope path={['page-1']}>
		<usersTable.Provider id='users' defaultValue={{ filter: 'active' }}>
			<UsersTable />
		</usersTable.Provider>
	</CacheScope>
</CacheProvider>

// imperatively, from anywhere — address the absolute { path, id }
const live = usersTable.getFromCache({ path: ['page-1'], id: 'users' })
if (live) live.filter = 'archived'
```

A capability attached in the factory lives as long as the **cache entry**, not as long as one `Provider`
mount — so a cached, persisted store keeps syncing while nothing renders it.

→ [Full docs](https://ez-kit-docs.vercel.app/docs/va-store/cache)

---

### History

`pipe(proxy(...), withHistory(options?))` adds an undo/redo stack, backed by the same
`@ez-kit/store-core/history` engine every `@ez-kit/*` store uses:

```tsx
import { pipe, useHistory, withHistory } from '@ez-kit/va-store'
import { proxy } from 'valtio'

const state = pipe(proxy({ count: 0 }), withHistory())

function Toolbar() {
	const { undo, redo, canUndo, canRedo } = useHistory(state)
	return (
		<>
			<button
				disabled={!canUndo}
				onClick={undo}
			>
				Undo
			</button>
			<button
				disabled={!canRedo}
				onClick={redo}
			>
				Redo
			</button>
		</>
	)
}
```

Applying `withHistory`'s enhancer flips on Valtio's `unstable_enableOp` globally for the process — it's how
`subscribe` gets real operation payloads instead of always-empty ones, and it's what lets
`shouldRecord` inspect which paths changed. This is harmless (every other `subscribe()` call in
this codebase ignores its op argument) but it is process-wide: once any store in your app calls
`withHistory`, every Valtio proxy's `subscribe` callbacks start receiving populated `ops` instead
of `[]`.

### Persist

Mirror a Valtio store into an external substrate — the URL, `localStorage`/`sessionStorage`, IndexedDB, or your own — and back, in both directions. The proxy stays the **synchronous** source of truth; the substrate is a throttled, rehydratable projection of it.

Snapshot persistence takes an explicit storage source. Import the middleware and adapters from
`@ez-kit/va-store/persist`.

```ts
const options = {
	name: 'preferences',
	storage: createJSONStorage(localStorageAdapter()),
}

const store = persist(proxy({ density: 'comfortable' }), options)
```

For React Router, connect a store with `ReactRouterPersistProvider` inside its route. Adapters with
`subscribe` can also refresh an existing store when data changes externally.

Field-based configurations using `withPersist` continue to use a `SourcePort`. The following
example shows that API for applications migrating existing fields.

```tsx
import { createContextStore } from '@ez-kit/va-store'
import { PersistProvider, withPersist } from '@ez-kit/va-store/persist'
import { persistUrl } from '@ez-kit/va-store/persist/url'
import { reactRouterAdapter } from '@ez-kit/va-store/persist/url/react-router'
import { persistLocalStorage, localStorageAdapter } from '@ez-kit/va-store/persist/storage'
import { proxy } from 'valtio'

// Decorate the fields to sync. Primitives need no parser — it's auto-resolved.
class Filters {
	@persistUrl() q = '' // → ?q=…
	@persistLocalStorage() density = 'comfortable' // → localStorage
}

// Persistence is a capability attached to the proxy in the factory. Request-scoped, SSR-correct.
// `withPersist` with no `fields` discovers the decorators.
const filtersStore = createContextStore(() => pipe(proxy(new Filters()), withPersist()))

function Page() {
	return (
		<PersistProvider adapters={[reactRouterAdapter, localStorageAdapter()]}>
			<filtersStore.Provider>
				<Filters />
			</filtersStore.Provider>
		</PersistProvider>
	)
}
```

Read with `useSnapshot()`, write through the raw proxy from `useStore()`. Storage adapters are inert on the server; gate on `useHydrated(store)` when the post-hydration fill would cause a flash. Can't use build-time decorators? Pass the accessor builder instead — `pipe(proxy({ q: '' }), withPersist({ fields: (field) => [field((s) => s.q, urlField())] }))` — and the builder's selectors are typed against the proxy `pipe` feeds the enhancer.

`withPersist` composes with [`withHistory`](#history) — `pipe(proxy({ … }), withHistory(), withPersist())`, in attachment order — as they're both [capabilities](https://ez-kit-docs.vercel.app/docs/va-store/capabilities) attached to the same proxy.

Subpaths (optional peers, install only what you use):

| Import                                      | Peer              |
| ------------------------------------------- | ----------------- |
| `@ez-kit/va-store/persist`                  | — (zero-dep core) |
| `@ez-kit/va-store/persist/url`              | — (zero-dep core) |
| `@ez-kit/va-store/persist/storage`          | — (zero-dep core) |
| `@ez-kit/va-store/persist/url/react-router` | `react-router`    |
| `@ez-kit/va-store/persist/url/next`         | `next`            |

→ [Full docs](https://ez-kit-docs.vercel.app/docs/va-store/persist)

### Scoped persistence and source lifetime

`StoreProvider` also accepts a map: `persist={{ browser: browserAdapter, server: serverAdapter }}`
with `defaultSource='browser'`. A map key names its source; fields can omit source to use the default.
Nested providers inherit sources and can override a name locally. Registration alone never enables
fallback or writes to every source.

Memoize adapters or declare them at module scope. Recreating the map with the same adapters is fine;
changing a name, port, adapter kind or defaultSource requires remounting the provider. A retained
cache entry keeps its birth registry: remount its cache too when changing accounts or backends.

Cached stores automatically persist under their existing `path + name + id`, plus the persisted
field. Ordinary context providers accept `address={{ path: ['devices'], name: 'panel', id: 'workspace' }}`.
Changing address recreates that instance. Different live instances cannot share one source address.

Restoration starts automatically. Configure `restore: { timeoutMs: 2000 }` on `withPersist` and read
`usePersistStatus(store)` for a loading gate. Timeout never saves defaults; late replies are ignored.
A cache-hit retains its state/status without another initial read. `persistHandle(store, source)`
provides `restore`, `flush`, `reset`, `getStatus` and `subscribe`; `usePersistence().resetScope` removes
an entire scope, including unmounted records. URL adapters do not offer full persistent scope deletion.

This release intentionally includes breaking changes in a minor. See the
[migration guide](../store-persist/MIGRATION.md) before upgrading persisted applications.

Persistence restore options accept a source map for independent policies while retaining shared defaults:
`restore: { timeoutMs: 2000, sources: { draftsApi: { timeoutMs: 10000 } } }`. Source-specific helpers
accept aliases such as `source: 'browser'`; explicit handles/reset paths diagnose unknown selections.
Each binding owns its throttle window, while one acknowledged queue still serializes each source.

Write defaults remain throttleMs/clearOnDefault; write.sources overrides them per effective source
alias. Use restore.sources[alias].timeoutMs = null to disable an inherited deadline. Explicit
handle.restore accepts RestoreCallOptions (timeoutMs only); configure externalChanges on the
source lifecycle. IndexedDB cross-tab updates still require explicit restore.

Explicit cache remove/clear keeps mounted instances and persistence active until their last Provider
leaves, then overrides keepalive. Container unmount forcibly releases every entry. Default snapshots
preserve supported data serializers without running incoming-data validation; unsupported opaque
serialization fails before I/O. React Router preserves arbitrary location.state using read-only
location-key observation with explicit synchronous-publication requirements. Custom sources can
import SourceMutationCancelledError from this package's persist entry to report proven non-commit.
