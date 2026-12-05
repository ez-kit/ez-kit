# @ez-kit/store-persist

Shared snapshot persistence for `@ez-kit/zu-store` and `@ez-kit/va-store`.
Applications import `persist` and the storage adapters from their binding package.
A store declares its storage and the fields to save in its initializer.

Use a `PersistBinding` for object storage or `createJSONStorage` for a string storage.
React Router query storage uses one provider inside the router. Cached stores use their
instance identity to scope keyed snapshots.

- [Zustand persist guide](https://ez-kit-docs.vercel.app/docs/zu-store/persist)
- [Valtio persist guide](https://ez-kit-docs.vercel.app/docs/va-store/persist)
