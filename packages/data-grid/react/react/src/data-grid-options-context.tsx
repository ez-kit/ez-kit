import { mergeGridDefaults } from '@ez-kit/data-grid-core'
import { createContext, useContext, useMemo } from 'react'

import { joinClassNames } from './utils/class-names'

import type { GridFeatures } from './types'
import type { LayoutClassNames, UseDataGridConfig } from './use-data-grid'
import type { CreatingConfig, DeletingConfig, EditingConfig } from '@ez-kit/data-grid-core'
import type { TableFeatures } from '@tanstack/table-core'
import type { ReactNode } from 'react'

/**
 * The mergeable subset of {@link UseDataGridConfig} — feature toggles and their config
 * objects (`sorting`, `pagination`, `filtering`, `globalFiltering`, `selection`,
 * `visibility`, `expanding`, `pinning`, `resizing`, `layout`,
 * `fallbacks`, …) that can be supplied once as defaults (app-level `DataGridOptionsProvider`
 * or kit-level `createDataGrid({ defaults })`) and merged **under** each instance's own
 * config.
 *
 * Excludes the per-instance data inputs and controlled-state bindings — `data`, `columns`,
 * `state`, `onStateChange` — which are meaningless as shared application defaults.
 * `devtoolsKey` is also per-instance because TanStack uses it to identify one mounted table.
 *
 * `context` is a member here, typed `GridContextRecord`, and a `DataGridOptionsProvider` writes it
 * through this type. The factory does not: `createDataGrid({ defaults })` takes this type without
 * `context`, because `createDataGrid({ context })` is the factory's one entry point for it — the
 * one that gives the bundle its context type.
 *
 * `creating`, `editing` and `deleting` keep their full shape except for the callback that
 * makes them run: a defaults layer describes *how* a write looks (`mode`, `confirmation`)
 * for every grid in the app, while the grid that supplies `onSave` / `onDelete` is the one
 * that actually gets the feature. A grid left without a handler resolves the feature away
 * rather than rendering a trigger that would throw on commit — see `useDataGrid`.
 */
export type DataGridDefaultOptions<TFeatures extends TableFeatures, TRow extends object> = Omit<
	UseDataGridConfig<TFeatures, TRow>,
	'data' | 'columns' | 'state' | 'onStateChange' | 'creating' | 'editing' | 'deleting' | 'features' | 'devtoolsKey'
> & {
	/**
	 * The feature set, optional here alone.
	 *
	 * `features` is required on {@link UseDataGridConfig} because that is the boundary the caller
	 * writes — core gives it no default on purpose. A defaults layer is not that boundary: a kit
	 * or an app may state the set once for every grid below it, and most state nothing at all, so
	 * requiring it here would make an empty `defaults` object illegal. Whatever a layer does
	 * supply is merged like any other option, and the instance config still has to name a set.
	 */
	features?: TFeatures
	/**
	 * How create looks. The grid that supplies `onSave` decides whether it exists at all.
	 *
	 * The `boolean` arm is kept, exactly as on every other feature: a defaults layer must be able
	 * to say `creating: false` and switch the feature off for a whole subtree without restating
	 * the settings, which is the same reason the instance config carries it.
	 */
	creating?: boolean | PartialBy<CreatingConfig<TRow>, 'onSave'>
	/** How edit looks. The grid that supplies `onSave` decides whether it exists at all. */
	editing?: boolean | PartialBy<EditingConfig<TRow>, 'onSave'>
	/** How delete looks. The grid that supplies `onDelete` decides whether it exists at all. */
	deleting?: boolean | PartialBy<DeletingConfig<TRow>, 'onDelete'>
}

/** Alias used at the context boundary where the row type is erased (mirrors the cell-type registry). */
type AnyDefaultOptions = DataGridDefaultOptions<GridFeatures, object>

/**
 * `TConfig` with `TKey` made optional — relaxes the callbacks that are required on an
 * instance config but cannot be supplied by a shared defaults layer.
 */
type PartialBy<TConfig, TKey extends keyof TConfig> = TConfig extends unknown
	? Omit<TConfig, TKey> & Partial<Pick<TConfig, TKey>>
	: never

/** Untyped record view used when handing options to the row-agnostic {@link deepMerge}. */
type OptionsRecord = Record<string, unknown>

/** Just enough of `layout` to reach its classes while the row type is erased. */
type LayoutRecord = { classNames?: LayoutClassNames }

/**
 * Joins the two layers' classes per key instead of letting the upper one replace the lower.
 *
 * Classes are the one option that composes rather than decides: a kit's frame and an app's
 * accent on the same grid are both wanted, and a layer has no way to restate what it did not
 * write. Every other option replaces, because naming it is a decision that overrides the one
 * below — `pageSize: 50` over `pageSize: 20` means fifty, not seventy.
 *
 * Conflicts are not resolved here. This package emits no styling and knows nothing about
 * Tailwind, so it cannot tell `border` and `border-0` apart — a consumer that needs that runs
 * its own value through `cn()` / `twMerge` before handing it over.
 */
function joinLayoutClassNames(
	base: LayoutClassNames | undefined,
	over: LayoutClassNames | undefined,
): LayoutClassNames | undefined {
	if (base === undefined || over === undefined) return over ?? base
	const root = joinClassNames(base.root, over.root)
	const wrapper = joinClassNames(base.wrapper, over.wrapper)
	const scroll = joinClassNames(base.scroll, over.scroll)
	return {
		...(root !== undefined ? { root } : {}),
		...(wrapper !== undefined ? { wrapper } : {}),
		...(scroll !== undefined ? { scroll } : {}),
	}
}

/**
 * Lays `over` on top of `base`: {@link deepMerge} for every option, then the two exceptions —
 * the class join on the one option that accumulates, and the wholesale replacement of the one
 * that must never accumulate. Used wherever two option layers meet, so the two orderings a
 * consumer can build — nested providers, and factory / provider / instance — behave the same.
 *
 * ## Why `features` replaces
 *
 * `tableFeatures({ … })` returns the caller's own `{}`-literal, which is exactly what
 * {@link deepMerge}'s `isMergeableObject` accepts — so without this line a grid that deliberately
 * narrows below a kit-wide set would silently run on the **union** of the two. Composing a set is
 * a decision about what exists: v9 registers nothing by default, and a feature's absence is as
 * deliberate as its presence (it is what makes `state.sorting`, `table.editing` and
 * `row.getIsEditing` not exist). A merge cannot express "and not that one", and there is no error
 * anywhere when it swallows the attempt.
 *
 * It is therefore the mirror image of `layout.classNames` directly above, and the two are the only
 * options that are not plain `deepMerge`: classes accumulate because a layer cannot restate what it
 * did not write, `features` replaces because naming a set *is* the restatement.
 *
 * This was written while nothing in the repo put `features` in a defaults layer, so with only one
 * layer naming it the reference passed through untouched either way. `createDataGrid({ features })`
 * now does exactly that, and `create-data-grid.test.tsx` covers the replacement it depends on — so
 * the line below is load-bearing rather than pre-emptive, and removing it would silently widen
 * every grid that narrows beneath a bound bundle.
 */
function mergeOptionLayers(base: OptionsRecord, over: OptionsRecord): OptionsRecord {
	const merged = mergeGridDefaults(base, over)
	// Preserve presentation defaults across a strategy switch. Leave conflicts
	// written together intact so the core validator rejects them.
	for (const key of ['creating', 'editing', 'deleting']) {
		const local = over[key] as OptionsRecord | undefined
		if (!local || typeof local !== 'object') continue
		const handler = key === 'deleting' ? 'onDelete' : 'onSave'
		const resolved = { ...(merged[key] as OptionsRecord) }
		merged[key] = resolved
		if (local.batch === true) {
			if (local[handler] === undefined) Reflect.deleteProperty(resolved, handler)
			const bulk = resolved.bulk
			if (bulk && typeof bulk === 'object' && !(local.bulk as OptionsRecord | undefined)?.onDelete) {
				const options = { ...bulk } as OptionsRecord
				delete options.onDelete
				resolved.bulk = options
			}
		} else if (typeof local[handler] === 'function' || local.batch === false) {
			delete resolved.batch
			if (key === 'deleting' && local.bulk === undefined && (base[key] as OptionsRecord | undefined)?.batch === true)
				delete resolved.bulk
		}
	}
	if (over.features !== undefined) merged.features = over.features
	const classNames = joinLayoutClassNames(
		(base.layout as LayoutRecord | undefined)?.classNames,
		(over.layout as LayoutRecord | undefined)?.classNames,
	)
	if (classNames === undefined) return merged
	return { ...merged, layout: { ...(merged.layout as LayoutRecord | undefined), classNames } }
}

const EMPTY_OPTIONS: AnyDefaultOptions = {}

/**
 * Default is **empty** — with no provider and no factory `defaults`, instance config
 * flows through untouched and behaviour is identical to calling `useDataGrid` directly.
 */
const DataGridOptionsContext = createContext<AnyDefaultOptions>(EMPTY_OPTIONS)

export type DataGridOptionsProviderProps<TFeatures extends TableFeatures, TRow extends object> = {
	/** Default grid options merged under every descendant `useDataGrid` call. */
	defaults: DataGridDefaultOptions<TFeatures, TRow>
	children: ReactNode
}

/**
 * Supplies application-level default grid options to every descendant `useDataGrid` call.
 *
 * Defaults are merged **under** each instance's own config (instance wins) with a per-feature
 * deep merge, so `pagination: true` here plus `pagination: { pageSize: 20 }` at the call site
 * resolve together. Providers nest: a child provider's defaults are deep-merged on top of the
 * parent's, letting a subtree refine app-wide defaults without repeating them.
 */
export function DataGridOptionsProvider<TFeatures extends TableFeatures, TRow extends object>({
	defaults,
	children,
}: DataGridOptionsProviderProps<TFeatures, TRow>) {
	const parent = useContext(DataGridOptionsContext)
	const merged = useMemo(
		() => mergeOptionLayers(parent as OptionsRecord, defaults as OptionsRecord) as AnyDefaultOptions,
		[parent, defaults],
	)
	return <DataGridOptionsContext.Provider value={merged}>{children}</DataGridOptionsContext.Provider>
}

/**
 * Reads the merged default grid options contributed by ancestor {@link DataGridOptionsProvider}s.
 * The context stores options with the row type erased (`object`); the double cast re-applies the
 * caller's `TRow` — safe because defaults are structural feature config, not row-bound values.
 */
export function useDataGridOptions<TFeatures extends TableFeatures, TRow extends object>(): DataGridDefaultOptions<
	TFeatures,
	TRow
> {
	return useContext(DataGridOptionsContext) as unknown as DataGridDefaultOptions<TFeatures, TRow>
}

/**
 * Composes the three option layers into the final instance config.
 * Precedence, low → high: factory `defaults` < provider `defaults` < instance `config`.
 * Deep and immutable — nested feature settings combine; instance values win on conflict.
 * The exception is `layout.classNames`, which accumulates: see {@link joinLayoutClassNames}.
 */
export function mergeGridOptionLayers<TFeatures extends TableFeatures, TRow extends object>(
	factoryDefaults: DataGridDefaultOptions<TFeatures, TRow> | undefined,
	providerDefaults: DataGridDefaultOptions<TFeatures, TRow>,
	config: UseDataGridConfig<TFeatures, TRow>,
): UseDataGridConfig<TFeatures, TRow> {
	const base = factoryDefaults
		? (mergeOptionLayers(factoryDefaults, providerDefaults) as typeof providerDefaults)
		: providerDefaults
	return mergeOptionLayers(base, config) as UseDataGridConfig<TFeatures, TRow>
}

/**
 * The **factory** layer, carried through the tree rather than through an argument.
 *
 * The layer is `createDataGrid`'s `defaults` with its `features`, `operators` and `context` folded
 * in — each has a factory field of its own, but there is one layer stack at runtime.
 *
 * `createDataGrid({ defaults })` binds that layer into the `useDataGrid` it returns, which
 * covers the controlled form (the caller builds the table, then passes it to `<DataGrid table={…} />`).
 * The uncontrolled form runs `useDataGrid` *inside* `<DataGrid>`, where no such argument can
 * reach it — so the bound `DataGrid` also provides them here and the hook picks them up.
 *
 * Deliberately **not** the same context as {@link DataGridOptionsProvider}: an app-level
 * provider must outrank the kit's defaults, so the two layers cannot share one value.
 *
 * `undefined` means "no factory layer". A bare `<DataGrid>` sees that, and so does a grid
 * nested among another grid's children — the shared core re-provides `undefined`, so the layer
 * stops at the grid it configures.
 */
const GridFactoryDefaultsContext = createContext<AnyDefaultOptions | undefined>(undefined)

export type GridFactoryDefaultsProviderProps = {
	/** The factory layer bound by `createDataGrid` — `defaults`, plus `features` and `context`. */
	defaults: AnyDefaultOptions | undefined
	children: ReactNode
}

/** Publishes the factory option layer to every `useDataGrid` call inside the bound `<DataGrid>`. */
export function GridFactoryDefaultsProvider({ defaults, children }: GridFactoryDefaultsProviderProps) {
	return <GridFactoryDefaultsContext.Provider value={defaults}>{children}</GridFactoryDefaultsContext.Provider>
}

/**
 * Reads the factory option layer published by a bound `<DataGrid>`. Row type erased at the
 * context boundary and re-applied by the caller, exactly as in {@link useDataGridOptions}.
 */
export function useGridFactoryDefaults<TFeatures extends TableFeatures, TRow extends object>():
	DataGridDefaultOptions<TFeatures, TRow> | undefined {
	return useContext(GridFactoryDefaultsContext) as DataGridDefaultOptions<TFeatures, TRow> | undefined
}
