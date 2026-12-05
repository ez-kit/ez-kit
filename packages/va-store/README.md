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

Mirror a Valtio store into an external substrate — the URL, `localStorage`/`sessionStorage`, or your own — and back, in both directions. The proxy stays the **synchronous** source of truth; the substrate is a throttled, rehydratable projection of it.

Snapshot persistence takes an explicit storage source. Import the middleware and adapters from
`@ez-kit/va-store/persist`.

```ts
const options = {
	name: 'preferences',
	storage: createJSONStorage(localStorageAdapter()),
}

const store = persist(proxy({ density: 'comfortable' }), options)
```

For React Router, mount one `ReactRouterPersistProvider` inside the router and set `storage: createSearchParamsStorage()` on each URL-persisted store. Adapters with
`subscribe` can also refresh an existing store when data changes externally.

See the [persist guide](https://ez-kit-docs.vercel.app/docs/va-store/persist) for sources, route integration, restore and reset.
