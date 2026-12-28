import type { ServiceRegistry } from './service'
import type { StoreId } from './store-id'

/**
 * Cleanup returned by a plugin's `setup`; runs once when the cache releases the instance. A plugin that
 * needs no teardown returns nothing (`undefined`). (`undefined` rather than `| void` to satisfy the
 * project's `no-invalid-void-type` lint rule; the contract is identical.)
 */
export type PluginCleanup = (() => void) | undefined

/** Context handed to a plugin's `setup`: app-level services, the instance identity, and an SSR guard. */
export type PluginContext = {
	services: ServiceRegistry
	id: StoreId
	isServer: boolean
	cached?: boolean
}

/** Provider-scoped persistence controls. URL syncing is enabled unless explicitly disabled. */
export type ProviderPersistOptions = {
	url?: boolean
}

/**
 * A capability bound to an instance's lifetime. `setup` runs once on instance creation; its returned
 * cleanup runs when the instance is released. A plugin reaches app-level services only via `ctx.services`.
 */
export type StorePlugin<T = unknown> = {
	name: string
	setup(instance: T, ctx: PluginContext): PluginCleanup
	/** Connect while a cached instance has at least one committed observer. */
	observe?(instance: T, ctx: PluginContext): PluginCleanup
	/** Connect URL persistence while this Provider is active. */
	observeUrl?(instance: T, ctx: PluginContext): PluginCleanup
	/** A retained instance needs commit-phase URL reconciliation before a new reader mounts. */
	waitForUrl?(services: ServiceRegistry): boolean
	/** Validate birth-scoped services on a cache hit without repeating setup. */
	validateContext?(instance: T, ctx: PluginContext): void
	/** Optional pure synchronous render seed (SSR-safe). Setup/observer wiring stays client-only. */
	seedRender?(instance: T, ctx: PluginContext): void
}
