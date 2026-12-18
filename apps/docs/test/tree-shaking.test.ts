// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { bundledCodeOf, entryPointsPulledBy } from './tree-shaking/bundle'

/**
 * Guards what a consumer's bundler actually pulls in when it imports one thing from a package.
 *
 * The packages are ESM and declare `sideEffects: false`, which is necessary for tree shaking and
 * nowhere near sufficient: a single top-level call or property read that a bundler cannot prove
 * pure anchors everything behind it. `zu-store` and `va-store` both did exactly that — their
 * default cache was built with a bare `createStoreCache()` and destructured — so an app importing
 * only `createContextStore` carried the whole `store-core/cache` graph for a cache it never
 * mounted. Nothing failed: the packages built, the types were right, and
 * `size-limit` measures whole entry points rather than what a partial import drags along.
 *
 * Each case states the **complete** set of entry points its imports may reach, so anything newly
 * pulled in fails here rather than in someone's bundle — a forbidden-list would only catch the
 * regressions we already thought of. The sets are read against `everything`, which pulls the whole
 * surface: that is what makes an absence meaningful rather than an artifact of a build that
 * resolved nothing.
 *
 * To add a case, name the export and run the test; the failure prints the set to record. The
 * export name is checked for free — esbuild fails the bundle outright on one the entry lacks.
 */

const REPO_ROOT = resolve(__dirname, '../../..')

const entryOf = (directory: string) => resolve(REPO_ROOT, 'packages', directory, 'dist/index.js')

/** A package's built **subpath** entry — `entryOf` reaches only the root one. */
const subpathEntryOf = (directory: string, subpath: string) =>
	resolve(REPO_ROOT, 'packages', directory, 'dist', subpath)

type Package = {
	name: string
	entry: string
	/** Entry points only the full surface reaches. Each is one a narrow case proves it can drop. */
	shakeable: readonly string[]
	cases: readonly { imports: readonly string[]; pulls: readonly string[] }[]
}

const PACKAGES: readonly Package[] = [
	{
		name: '@ez-kit/overlay-react',
		entry: entryOf('overlay/react'),
		shakeable: ['@ez-kit/store-core', '@ez-kit/zu-store'],
		cases: [
			{ imports: ['createOverlay'], pulls: ['@ez-kit/overlay-react'] },
			{ imports: ['OverlayProvider'], pulls: ['@ez-kit/overlay-react', '@ez-kit/store-core', '@ez-kit/zu-store'] },
		],
	},
	{
		name: '@ez-kit/zu-store',
		entry: entryOf('zu-store'),
		shakeable: ['@ez-kit/store-core/cache', '@ez-kit/store-core/history'],
		cases: [
			{ imports: ['createContextStore'], pulls: ['@ez-kit/store-core', '@ez-kit/zu-store'] },
			{ imports: ['useStoreState'], pulls: ['@ez-kit/zu-store'] },
			{
				imports: ['createCachedStore'],
				pulls: ['@ez-kit/store-core', '@ez-kit/store-core/cache', '@ez-kit/zu-store'],
			},
		],
	},
	{
		name: '@ez-kit/va-store',
		entry: entryOf('va-store'),
		shakeable: ['@ez-kit/store-core/cache', '@ez-kit/store-core/history'],
		cases: [
			{ imports: ['createContextStore'], pulls: ['@ez-kit/store-core', '@ez-kit/va-store'] },
			{
				imports: ['createCachedStore'],
				pulls: ['@ez-kit/store-core', '@ez-kit/store-core/cache', '@ez-kit/va-store'],
			},
		],
	},
	{
		name: '@ez-kit/query-react',
		entry: entryOf('query/react'),
		shakeable: [],
		cases: [
			{ imports: ['Query', 'QueryProvider'], pulls: ['@ez-kit/query-react'] },
			{ imports: ['InfiniteQuery'], pulls: ['@ez-kit/query-react'] },
			{ imports: ['Mutation'], pulls: ['@ez-kit/query-react'] },
		],
	},
	/**
	 * The data-grid subpath entries.
	 *
	 * Unlike the store packages, these are read from their **own** built entry rather than from
	 * the package root, because the root is the thing they exist to avoid. `dist/index.js` is one
	 * pre-bundled file and a bundler shakes nothing out of it: importing `extractState` from `.`
	 * measured the same as importing the whole `DataGrid`, while through its own entry it is a
	 * rounding error. What the cases below hold is that each entry stays clear of the graph the
	 * root drags in — `@tanstack/table-core` above all, which arrives through
	 * `@ez-kit/data-grid-core` and is most of the difference.
	 *
	 * The root entry is listed first and on purpose: a subpath's set is only meaningful against
	 * something that *does* reach `@ez-kit/data-grid-core`, from the same package and measured the
	 * same way. Without it four near-empty sets would be equally satisfied by a harness that
	 * resolved nothing — the role `shakeable` plays for the store packages, which these entries
	 * cannot borrow because their narrow case and their whole surface reach the same place.
	 */
	{
		name: '@ez-kit/data-grid-react',
		entry: entryOf('data-grid/react/react'),
		shakeable: ['@ez-kit/data-grid-core/virtualization'],
		cases: [
			{
				imports: ['DataGrid'],
				pulls: ['@ez-kit/data-grid-core', '@ez-kit/data-grid-core/virtualization', '@ez-kit/data-grid-react'],
			},
			{ imports: ['useFilters', 'FilterEditor'], pulls: ['@ez-kit/data-grid-core', '@ez-kit/data-grid-react'] },
		],
	},
	{
		name: '@ez-kit/data-grid-react/state',
		entry: subpathEntryOf('data-grid/react/react', 'state/index.js'),
		shakeable: [],
		cases: [{ imports: ['extractState', 'parseState'], pulls: ['@ez-kit/data-grid-react'] }],
	},
	{
		name: '@ez-kit/data-grid-react/contract',
		entry: subpathEntryOf('data-grid/react/react', 'contract.js'),
		shakeable: [],
		cases: [{ imports: ['GridFeature', 'FEATURE_COMPONENTS'], pulls: ['@ez-kit/data-grid-react'] }],
	},
	{
		name: '@ez-kit/data-grid-react/menu',
		entry: subpathEntryOf('data-grid/react/react', 'menu.js'),
		shakeable: [],
		cases: [{ imports: ['toMenuSections'], pulls: ['@ez-kit/data-grid-react'] }],
	},
	{
		name: '@ez-kit/data-grid-react/cell-types',
		entry: subpathEntryOf('data-grid/react/react', 'cell-types/index.js'),
		shakeable: [],
		cases: [{ imports: ['formatNumber', 'truncateText'], pulls: ['@ez-kit/data-grid-react'] }],
	},
	/**
	 * `./kit` is the entry the kits' own blocks import, and the one that made splitting them worth
	 * doing. Nearly every block imported `useGridMessages` from the adapter root, which anchored the
	 * whole of it into any bundle that reached that block: a kit's `textCellType` alone bundled to
	 * roughly the size of the entire adapter. Through this entry the same primitives are cheap.
	 *
	 * So what this case guards is not a number but a rule — `./kit` must stay clear of the root.
	 * Reaching `@ez-kit/data-grid-react` here would mean a value was added to `kit.ts` that drags the
	 * compound back in, and every block in both kits would silently pay for it again.
	 */
	{
		name: '@ez-kit/data-grid-react/kit',
		entry: subpathEntryOf('data-grid/react/react', 'kit.js'),
		shakeable: [],
		cases: [
			{
				imports: ['useGridMessages', 'PAGE_GAP', 'ActionBarVariant'],
				pulls: ['@ez-kit/data-grid-core', '@ez-kit/data-grid-react'],
			},
			{
				// The column panel's keyboard guard imports one attribute name and nothing else. It
				// still lands beside code that reaches the headless layer, so the set matches the case
				// above; what it must not bring — the compound and the drag stack — is asked of the
				// bundle's text below, since an entry-point set cannot see either.
				imports: ['useColumnDragKeyboardGuard'],
				pulls: ['@ez-kit/data-grid-core', '@ez-kit/data-grid-react'],
			},
		],
	},
	/**
	 * The heroui kit's per-cell-type entries.
	 *
	 * `./cell-types` is the nine-type barrel and stays the default; each type also builds on its own,
	 * because the barrel is one bundled file and a bundler does not shake a type out of it. Measured
	 * before the per-type entries existed, `textCellType` and `dateCellType` imported from the barrel
	 * cost the same to within a few bytes — which is what one indivisible unit looks like. Through
	 * their own entries each costs what it is: a text cell is small, a date cell carries its
	 * picker.
	 *
	 * Only the heroui kit is listed. `@ez-kit/data-grid-shadcn` is `private` and ships as a registry
	 * item rather than an npm package, so a consumer copies its source and their own bundler sees the
	 * modules directly — there is no published `dist` for this harness to measure.
	 */
	{
		name: '@ez-kit/data-grid-heroui/cell-types/text',
		entry: subpathEntryOf('data-grid/react/heroui', 'cell-types/text.js'),
		shakeable: [],
		cases: [
			{
				// Note what is absent: `@ez-kit/data-grid-core`, and with it `@tanstack/table-core`. A
				// text cell renders a value and needs nothing the headless layer owns, so through its
				// own entry it reaches neither.
				imports: ['textCellType'],
				pulls: ['@ez-kit/data-grid-heroui', '@ez-kit/data-grid-react'],
			},
		],
	},
	{
		name: '@ez-kit/data-grid-heroui/pagination',
		entry: subpathEntryOf('data-grid/react/heroui', 'pagination/index.js'),
		shakeable: [],
		cases: [
			{
				imports: ['paginationComponents'],
				pulls: ['@ez-kit/data-grid-core', '@ez-kit/data-grid-heroui', '@ez-kit/data-grid-react'],
			},
		],
	},
	/**
	 * The server-grouping row model, imported alone from `@ez-kit/data-grid-core/features`.
	 *
	 * It is our own factory (see `features/entry.ts`), not a re-export of upstream's
	 * `createGroupedRowModel`, so nothing here should reach the client grouped row model's graph —
	 * `createManualGroupedRowModel` builds a tree or reads flat-response adapters and touches
	 * nothing the client model owns.
	 */
	{
		name: '@ez-kit/data-grid-core/features (createManualGroupedRowModel)',
		entry: subpathEntryOf('data-grid/core', 'features/index.js'),
		shakeable: [],
		cases: [
			{
				imports: ['createManualGroupedRowModel'],
				pulls: ['@ez-kit/data-grid-core', '@ez-kit/data-grid-core/features'],
			},
		],
	},
]

/**
 * The feature set, which is what the TanStack Table v9 migration was for.
 *
 * Under v8 the grid registered its features through the internal `_features` option and every
 * feature was reachable from every table, so this could not be asked at all. Under v9 a table is
 * assembled from the set the consumer names, and the promise is that a grid built without
 * `editingFeature` does not carry the editing code. That is the *whole* bundle argument for the
 * migration, so it gets a case rather than a paragraph.
 *
 * The question is asked with {@link bundledCodeOf} rather than {@link entryPointsPulledBy}: every
 * feature lives behind the one `@ez-kit/data-grid-core/features` entry point, so "which entry
 * points came along" cannot tell the two sets apart. `row_getIsEditing` is the row-API key
 * `editingFeature` installs and nothing else in the package names it, so its presence in the
 * output is the editing implementation surviving the shake.
 */
const FEATURES_ENTRY = subpathEntryOf('data-grid/core', 'features/index.js')
/** The row-API key `editingFeature` installs — present in a bundle exactly when its code is. */
const EDITING_MARKER = 'row_getIsEditing'
/** The table member `cellFlashingFeature` installs — present in a bundle exactly when its code is. */
const FLASHING_MARKER = '_flashRequests'
/** A set that registers sorting and nothing else. */
const SORTING_ONLY = ['tableFeatures', 'rowSortingFeature', 'createSortedRowModel']

describe('@ez-kit/data-grid-core/features', () => {
	// The control: without it an absence below would also be satisfied by a build that resolved
	// nothing. Naming `editingFeature` must bring the editing implementation with it.
	it('reaches the editing implementation when the set registers it', async () => {
		const code = await bundledCodeOf(FEATURES_ENTRY, [...SORTING_ONLY, 'editingFeature'])

		expect(code).toContain(EDITING_MARKER)
	})

	/**
	 * The promise, stated directly.
	 *
	 * It did not hold when this case was written. `allDataGridFeatures` was declared on the features
	 * entry itself as a top-level `tableFeatures({ ...stockFeatures, …, editingFeature, … })` call
	 * whose argument object spreads, and an object spread may run getters — so esbuild kept the whole
	 * expression and every feature named in it, whatever the importer asked for. Whichever single
	 * name you imported, you got nearly everything, which cancelled the migration's headline
	 * benefit.
	 *
	 * A `/* @__PURE__ *\/` annotation did not fix it — it cost the bytes of the comments and saved
	 * nothing. Moving the declaration to `@ez-kit/data-grid-core/features/all` did: a single feature
	 * or a sorting-only set now costs a rounding error, while that same set plus `editingFeature`
	 * costs what a feature with a real implementation behind it weighs. The point is that you pay it
	 * when you register it and not before.
	 */
	it('does not reach the editing implementation when the set omits it', async () => {
		const code = await bundledCodeOf(FEATURES_ENTRY, SORTING_ONLY)

		expect(code).not.toContain(EDITING_MARKER)
	})

	// The same promise for cell flashing, whose request atom is the one thing it installs.
	it('reaches the flashing implementation when the set registers it', async () => {
		const code = await bundledCodeOf(FEATURES_ENTRY, [...SORTING_ONLY, 'cellFlashingFeature'])

		expect(code).toContain(FLASHING_MARKER)
	})

	it('does not reach the flashing implementation when the set omits it', async () => {
		const code = await bundledCodeOf(FEATURES_ENTRY, SORTING_ONLY)

		expect(code).not.toContain(FLASHING_MARKER)
	})

	it('costs meaningfully less than the whole surface', async () => {
		const [narrow, everything] = await Promise.all([
			bundledCodeOf(FEATURES_ENTRY, SORTING_ONLY),
			bundledCodeOf(FEATURES_ENTRY),
		])

		expect(narrow.length).toBeLessThan(everything.length / 2)
	})
})

/**
 * The ready-made operator set, on `@ez-kit/data-grid-core/operators`.
 *
 * Two promises. A grid that never imports the set never carries it: `createTable` resolves a
 * column's operators from whatever set it is handed, so nothing on the main entry may name the
 * ready-made one. And the constants named after its ids cost nothing beyond themselves: importing
 * `FilterOperator` alone used to carry every built-in comparison and label, because the sets were
 * assembled with array spreads, which a bundler cannot drop. Now each definition is its own object
 * literal and each list names its members one by one.
 *
 * `.endsWith(` is written by the text `endsWith` comparison and by nothing else on the entry, so
 * its presence is the comparisons surviving the shake.
 */
const OPERATORS_ENTRY = subpathEntryOf('data-grid/core', 'operators/index.js')
/** A literal from the body of one ready-made `filterFn` — present exactly when the comparisons are. */
const COMPARISON_MARKER = '.endsWith('

describe('@ez-kit/data-grid-core/operators', () => {
	it('is not reached by createTable', async () => {
		expect(await entryPointsPulledBy(entryOf('data-grid/core'), ['createTable'])).not.toContain(
			'@ez-kit/data-grid-core/operators',
		)
	})

	// By text as well as by entry point: a definition hoisted into a shared chunk would fold onto the
	// main entry's name, and only its body would give it away.
	it('carries no comparison anywhere on the main entry', async () => {
		expect(await bundledCodeOf(entryOf('data-grid/core'))).not.toContain(COMPARISON_MARKER)
	})

	// Not even the main entry: the definitions import types only, so the set is self-contained.
	it('reaches exactly these entry points for the ready-made set', async () => {
		expect(await entryPointsPulledBy(OPERATORS_ENTRY, ['defaultOperators'])).toEqual([
			'@ez-kit/data-grid-core/operators',
		])
	})

	// The control: without it the absences below would also be satisfied by a bundle that
	// resolved nothing.
	it('carries the comparisons with the set', async () => {
		expect(await bundledCodeOf(OPERATORS_ENTRY, ['defaultOperators'])).toContain(COMPARISON_MARKER)
	})

	it.each(['FilterOperator', 'DEFAULT_OPERATOR_ICONS'])('carries no comparison with %s alone', async (name) => {
		expect(await bundledCodeOf(OPERATORS_ENTRY, [name])).not.toContain(COMPARISON_MARKER)
	})
	// The labels are the dictionary's: the set carries none, so a translated grid does not ship the
	// English beside its own.
	it('carries no English label with the set', async () => {
		expect(await bundledCodeOf(OPERATORS_ENTRY, ['defaultOperators'])).not.toContain('Greater than')
	})
})

/**
 * The shipped dictionaries, one subpath each under `@ez-kit/data-grid-core/messages/` — reported
 * here as their shared directory, `@ez-kit/data-grid-core/messages`.
 *
 * A grid pays for a translation only by importing it: nothing on the main entry names one, and the
 * Russian dictionary imports types only, so it reaches no entry but its own.
 */
const RU_MESSAGES_ENTRY = subpathEntryOf('data-grid/core', 'messages/ru.js')
/**
 * Code only the Russian dictionary holds. ASCII on purpose: esbuild escapes the dictionary's own
 * text as `\uXXXX` in the bundle it hands back.
 */
const RU_MARKER = 'PluralRules("ru")'

describe('@ez-kit/data-grid-core/messages/ru', () => {
	it('is not reached by createTable', async () => {
		expect(await entryPointsPulledBy(entryOf('data-grid/core'), ['createTable'])).not.toContain(
			'@ez-kit/data-grid-core/messages',
		)
	})

	it('carries no Russian anywhere on the main entry', async () => {
		expect(await bundledCodeOf(entryOf('data-grid/core'))).not.toContain(RU_MARKER)
	})

	it('reaches no entry point but its own', async () => {
		expect(await entryPointsPulledBy(RU_MESSAGES_ENTRY, ['messages'])).toEqual(['@ez-kit/data-grid-core/messages'])
	})

	// The control for the absences above.
	it('carries the Russian with the dictionary', async () => {
		expect(await bundledCodeOf(RU_MESSAGES_ENTRY, ['messages'])).toContain(RU_MARKER)
	})
})

/**
 * The kit root, where the prebuilt `DataGrid` binds `allDataGridFeatures` and `createDataGrid`
 * must not.
 *
 * Binding the set is what makes the prebuilt honest — it already pulls all fourteen component
 * groups, which read the features' APIs and drag their implementations in whatever set a call
 * site names, so demanding `features` there bought a rounding error. Composing a grid through
 * `createDataGrid` is the path where the set still decides what ships, and both names live behind
 * the same package root: `DataGrid` in `./data-grid`, `createDataGrid` through `index.ts`'s star
 * re-export of the adapter.
 *
 * So the binding is one import away from cancelling the thing it is measured against. Move it up
 * into a module the star re-export reaches — or let a future `index.ts` name `allDataGridFeatures`
 * for any reason — and every composed grid silently carries every feature. Asked with
 * {@link bundledCodeOf} rather than {@link entryPointsPulledBy} because `features/all.js` and
 * `features/index.js` fold onto the same entry point name, which cannot tell them apart.
 */
describe('@ez-kit/data-grid-heroui', () => {
	const KIT_ENTRY = entryOf('data-grid/react/heroui')

	// The control: the prebuilt grid is the all-in one, and that is deliberate.
	it('reaches every feature through the prebuilt DataGrid', async () => {
		expect(await bundledCodeOf(KIT_ENTRY, ['DataGrid'])).toContain(EDITING_MARKER)
	})

	it('does not reach them through createDataGrid', async () => {
		expect(await bundledCodeOf(KIT_ENTRY, ['createDataGrid'])).not.toContain(EDITING_MARKER)
	})

	/**
	 * The kit's own blocks must not name the adapter's compound namespace.
	 *
	 * One line did: `table-adapters.tsx` split `<DataGrid.Footer>` out of the table's children
	 * with `child.type === DataGrid.Footer`, and reading one key off the compound keeps all 29
	 * components — which cost this entry several times its own weight until the check named
	 * `DataGridFooter` directly, and again until React Aria's own `TableFooter` removed the need
	 * to split anything at all. Every other reference to the adapter in either kit is an
	 * `import type`, which is erased — that was the only one, and the shadcn kit never had it.
	 * The case stays because the rule is about the namespace, not about that one call site.
	 *
	 * Asked with {@link bundledCodeOf}: `./core` legitimately reaches `@ez-kit/data-grid-react`,
	 * so entry-point sets cannot see the difference. `data-slot='filter-panel'` is written by the
	 * adapter's `FilterPanel` and by nothing in this group, so its presence is the compound
	 * surviving the shake. Note the marker is only unambiguous *here* — the kits' own
	 * `./filtering` group authors that same literal.
	 */
	/**
	 * The column panel's keyboard guard, asked of its text for the same reason: `./kit` reaches
	 * `@ez-kit/data-grid-react` whatever it imports. `filter-panel` is the compound surviving, as
	 * above, and the adapter-mismatch warning is written by the drag port's context and nothing
	 * else, so its presence is the drag stack coming along with a hook that only reads an attribute.
	 */
	it('keeps the panel keyboard guard clear of the compound and of the drag stack', async () => {
		const code = await bundledCodeOf(subpathEntryOf('data-grid/react/react', 'kit.js'), ['useColumnDragKeyboardGuard'])

		expect(code).not.toContain('filter-panel')
		expect(code).not.toContain('different drag-and-drop adapter')
		expect(code).toContain('data-column-dragging')
	})

	it('does not reach the compound namespace through a component group', async () => {
		const core = subpathEntryOf('data-grid/react/heroui', 'core/index.js')

		expect(await bundledCodeOf(core, ['coreComponents'])).not.toContain('filter-panel')
	})
})

/**
 * The kit root, where the prebuilt `DataGrid` binds `defaultOperators` and `createDataGrid` must not —
 * the same separation as the feature set above, one option over.
 *
 * A composed bundle has no operators unless it names a set, so the set's entry reaching it through
 * the kit root would be a cost it never asked for. Asked with {@link entryPointsPulledBy}: the
 * operators entry has a name of its own, so reaching it is a fact the set records directly. Move
 * the import into `index.ts` or a component group and the second case fails.
 */
describe.each(['heroui', 'shadcn'])('@ez-kit/data-grid-%s and the ready-made operators', (kit) => {
	const KIT_ENTRY = entryOf(`data-grid/react/${kit}`)

	it('reaches them through the prebuilt DataGrid', async () => {
		expect(await entryPointsPulledBy(KIT_ENTRY, ['DataGrid'])).toContain('@ez-kit/data-grid-core/operators')
	})

	it('does not reach them through createDataGrid', async () => {
		expect(await entryPointsPulledBy(KIT_ENTRY, ['createDataGrid'])).not.toContain('@ez-kit/data-grid-core/operators')
	})
})

/**
 * The adapter's root, where the compound `DataGrid` must not anchor its 29 components.
 *
 * Asked with {@link bundledCodeOf} rather than {@link entryPointsPulledBy} because this defect is
 * invisible to entry-point sets: `useDataGridTable` and `DataGrid` both reach
 * `@ez-kit/data-grid-core` and `@ez-kit/data-grid-react` and nothing else, before the fix and
 * after it. What differs is how much of the second one comes along, which is a question about the
 * bundle's text.
 *
 * It did not hold when this case was written. The namespace was assembled by 29 top-level
 * `DataGrid.Toolbar = Toolbar` statements, which esbuild cannot drop, so each one anchored its
 * component and everything that component reached, so any partial import paid for nearly the whole
 * package. One `/* @__PURE__ *\/`-annotated `Object.assign` with a flat object literal fixed it: a
 * hook or a single named component now costs a fraction of the surface.
 *
 * `{ DataGrid }` is the honest one to read beside those: it did not get cheaper and must not,
 * because that name is the whole compound namespace. What got cheaper is every import that never
 * asked for it. See `packages/data-grid/react/react/src/data-grid/data-grid.tsx` for why the
 * literal must stay flat, and why a getter namespace measured worse than doing nothing.
 *
 * Note this case, like every other one in this file, is an **esbuild** guarantee — that is what
 * {@link bundledCodeOf} bundles with. Rollup and Turbopack were probed on this defect and neither
 * was ever affected by it; esbuild's purity analysis is the strictest of the three, which makes it
 * a reasonable proxy and not a proof for whatever bundler a consumer runs.
 *
 * `data-slot='filter-panel'` is written by `FilterPanel` and by nothing else in the package, so
 * its presence in the output is a compound member surviving the shake.
 */
describe('@ez-kit/data-grid-react', () => {
	const ADAPTER_ENTRY = entryOf('data-grid/react/react')
	/** The slot `FilterPanel` stamps — present in a bundle exactly when that component is. */
	const FILTER_PANEL_MARKER = 'filter-panel'
	/** Bytes `shallow` may add over the root floor: its own body, with room for a comment. */
	const SHALLOW_BUDGET = 2048

	// The control: without it an absence below would also be satisfied by a build that resolved
	// nothing. The compound namespace must still carry its members.
	it('reaches a compound member through DataGrid', async () => {
		expect(await bundledCodeOf(ADAPTER_ENTRY, ['DataGrid'])).toContain(FILTER_PANEL_MARKER)
	})

	it('does not reach one through a hook', async () => {
		expect(await bundledCodeOf(ADAPTER_ENTRY, ['useDataGridTable'])).not.toContain(FILTER_PANEL_MARKER)
	})

	/**
	 * Every compound member is also exported by name, and naming one must not bring the rest.
	 *
	 * That is the whole point of the named exports: `DataGrid` costs the whole namespace whatever a
	 * call site renders, while a grid composed from named components pays for the ones it names. If
	 * a named import reached `FilterPanel`, the compound would be back and the saving with it.
	 */
	it.each(['DataGridFooter', 'DataGridRowCells', 'useDataGridRow'])(
		'does not reach a compound member through %s',
		async (name) => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, [name])).not.toContain(FILTER_PANEL_MARKER)
		},
	)

	/**
	 * The filter-panel hook shares its module with `FilterPanel`; a panel built on a kit's own
	 * filter component reads the hook and must not pay for the chips it replaces.
	 */
	it('does not reach one through the filter-panel hook', async () => {
		expect(await bundledCodeOf(ADAPTER_ENTRY, ['useFilters'])).not.toContain(FILTER_PANEL_MARKER)
	})

	/** And the bare root must stay bare — `<DataGrid>` as a host would hand the saving back. */
	it('does not reach one through DataGridRoot', async () => {
		expect(await bundledCodeOf(ADAPTER_ENTRY, ['DataGridRoot'])).not.toContain(FILTER_PANEL_MARKER)
	})

	it('costs meaningfully less than the whole surface', async () => {
		const [narrow, everything] = await Promise.all([
			bundledCodeOf(ADAPTER_ENTRY, ['useDataGridTable']),
			bundledCodeOf(ADAPTER_ENTRY),
		])

		expect(narrow.length).toBeLessThan(everything.length / 2)
	})

	/**
	 * `shallow` is the comparison the selector hooks recommend for a derived object, and a cell that
	 * reads its own store may import it and nothing else from the grid. It must cost no more than the
	 * floor every root import already pays, and must not bring the compound.
	 *
	 * "Reaches nothing else" is not the claim, because it is not true of any root import: the root's
	 * shared chunks — the selector hooks among them — survive a bundle of a single hook or helper,
	 * so `useDataGridTable` is the floor `shallow` is measured against rather than zero.
	 */
	it('adds nothing beyond the root floor through the selector comparison', async () => {
		const [comparison, floor] = await Promise.all([
			bundledCodeOf(ADAPTER_ENTRY, ['shallow']),
			bundledCodeOf(ADAPTER_ENTRY, ['useDataGridTable']),
		])

		expect(comparison).not.toContain(FILTER_PANEL_MARKER)
		expect(comparison.length - floor.length).toBeLessThan(SHALLOW_BUDGET)
	})

	/**
	 * `useGridContext` carries `withTypes`, and attaching it must not anchor the hook.
	 *
	 * A top-level `useGridContext.withTypes = withTypes` is the statement class the compound
	 * namespace above was fixed for: esbuild cannot drop it, so every import that reaches the
	 * module — `useDataGrid` does, for the context atom — would keep the hook and its imports. The
	 * annotated `Object.assign` over a flat literal is what keeps it droppable.
	 *
	 * `withTypes` is the property key of that literal and is written nowhere else in the package.
	 */
	describe('the grid-context reader', () => {
		const GRID_CONTEXT_READER_MARKER = 'withTypes'

		it('reaches a bundle through useGridContext', async () => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, ['useGridContext'])).toContain(GRID_CONTEXT_READER_MARKER)
		})

		it('does not reach a bundle that imports only the hook building the grid', async () => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, ['useDataGrid'])).not.toContain(GRID_CONTEXT_READER_MARKER)
		})

		it('does not reach a bundle that reads only the table', async () => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, ['useDataGridTable'])).not.toContain(GRID_CONTEXT_READER_MARKER)
		})
	})

	/**
	 * The `useItems` machinery — the per-grid source store, its runners, the list hooks — reaches a
	 * bundle with the grid, which mounts its host, and with the controls that read a list. It must
	 * not reach an import that has nothing to do with value lists.
	 *
	 * The marker is a fragment of the store's own development warning, written in one literal and
	 * nowhere else in the package.
	 */
	describe('the value-list store', () => {
		const ITEMS_STORE_MARKER = 'is a new function on this render'

		it('reaches a bundle through DataGrid', async () => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, ['DataGrid'])).toContain(ITEMS_STORE_MARKER)
		})

		it('does not reach a bundle that reads only the table', async () => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, ['useDataGridTable', 'useDataGridState'])).not.toContain(
				ITEMS_STORE_MARKER,
			)
		})

		it('does not reach a bundle through the footer', async () => {
			expect(await bundledCodeOf(ADAPTER_ENTRY, ['DataGridFooter'])).not.toContain(ITEMS_STORE_MARKER)
		})
	})
})

const FORM_REACT_ENTRY = entryOf('form/react/react')
/** A message only the schema renderer contains — present in a bundle exactly when it is. */
const SCHEMA_MARKER = 'is not a block; set "columns" on the container instead'

/**
 * `createForm` must not carry the schema renderer; `createSchemaForm` is the door to it.
 *
 * Asked with {@link bundledCodeOf} rather than through the `PACKAGES` table: every form package
 * ships as one dist file, so an entry-point set cannot tell the two factories apart — the renderer
 * either survived the shake or it did not.
 */
describe('@ez-kit/form-react schema renderer', () => {
	// The control: without it the absence below would also be satisfied by a build that resolved
	// nothing, or by a marker that no longer exists.
	it('is reached through createSchemaForm', async () => {
		expect(await bundledCodeOf(FORM_REACT_ENTRY, ['createSchemaForm'])).toContain(SCHEMA_MARKER)
	})

	it('is not reached through createForm', async () => {
		expect(await bundledCodeOf(FORM_REACT_ENTRY, ['createForm'])).not.toContain(SCHEMA_MARKER)
	})
})

/** The size-limit entry "config-layer helpers alone": everything it imports, and nothing else. */
const FORM_HELPERS = ['stripHiddenValues', 'clampToGridRange', 'GRID_MIN', 'GRID_MAX', 'FormFieldType']
/** Literals only the focus walk and the `<Form>` prop split contain. */
const FOCUS_WALK_MARKER = 'contenteditable'
const OPTION_SPLIT_MARKER = 'focusOnError'

/**
 * The config-layer helpers must carry none of the form's runtime. A top-level expression esbuild
 * cannot prove pure — a `.join()` on a literal array, an object built by spreading two others —
 * stays in every bundle of the entry whether or not anything reads it, and `size-limit` only shows
 * that as bytes on an entry nobody connects to the module that grew.
 */
describe('@ez-kit/form-react config-layer helpers', () => {
	it('reach the focus walk and the option split through createForm (control)', async () => {
		const code = await bundledCodeOf(FORM_REACT_ENTRY, ['createForm'])

		expect(code).toContain(FOCUS_WALK_MARKER)
		expect(code).toContain(OPTION_SPLIT_MARKER)
	})

	it('carry neither on their own', async () => {
		const code = await bundledCodeOf(FORM_REACT_ENTRY, FORM_HELPERS)

		expect(code).not.toContain(FOCUS_WALK_MARKER)
		expect(code).not.toContain(OPTION_SPLIT_MARKER)
	})

	/**
	 * A property only the map-group controller reads (its blur debounce). Not the `onGroup:` key
	 * prefix, which `form.Submit` imports too and would reach a `createForm` bundle on its own.
	 */
	const MAP_GROUP_MARKER = 'onBlurAsyncDebounceMs'

	it('reach the map-group controller through createForm (control)', async () => {
		expect(await bundledCodeOf(FORM_REACT_ENTRY, ['createForm'])).toContain(MAP_GROUP_MARKER)
	})

	it('do not carry the map-group controller on their own', async () => {
		expect(await bundledCodeOf(FORM_REACT_ENTRY, FORM_HELPERS)).not.toContain(MAP_GROUP_MARKER)
	})
})

/** A literal only the remote search defaults contain. */
const SEARCH_DEFAULTS_MARKER = 'debounce: 300'

/**
 * The same helpers come from `@ez-kit/form-core`, and an app that bundles it pays for every
 * top-level call there too: an unannotated `Object.freeze({…})` survives whether or not anything
 * reads the frozen object.
 */
describe('@ez-kit/form-core helpers', () => {
	const entry = entryOf('form/core')

	it('reach the search defaults through REMOTE_SEARCH_DEFAULTS (control)', async () => {
		expect(await bundledCodeOf(entry, ['REMOTE_SEARCH_DEFAULTS'])).toContain(SEARCH_DEFAULTS_MARKER)
	})

	it('do not carry them on their own', async () => {
		expect(await bundledCodeOf(entry, FORM_HELPERS)).not.toContain(SEARCH_DEFAULTS_MARKER)
	})
})

/** The imports of a form with one field kind and a submit button, composed through `createForm`. */
const ONE_FIELD_FORM = ['createForm', 'FormElement', 'TextField', 'SubmitButton']

/** The most of a kit root a one-field form may cost — see the case that reads it. */
const ONE_FIELD_SHARE = 0.6

/**
 * Per kit, a literal only its date block's code contains (`calendar`), and one only its searchable
 * selects' code contains (`combobox`).
 *
 * Literals rather than the module specifiers those blocks import (`react-day-picker`,
 * `@internationalized/date`, `@base-ui/react`): the harness leaves every non-workspace package
 * external, and esbuild keeps an external import statement whether or not anything still reads
 * its bindings, so a specifier stays in the text after the code that used it was dropped. A string
 * written in the block's own body is present exactly when that body is.
 */
const FORM_KITS = [
	{
		name: '@ez-kit/form-shadcn',
		entry: entryOf('form/react/shadcn'),
		/** `DateField`'s placeholder. */
		calendar: 'Pick a date',
		/** The searchable select's empty state. */
		combobox: 'No matches',
	},
	{
		name: '@ez-kit/form-heroui',
		entry: entryOf('form/react/heroui'),
		/** The date block's conversion into React Aria's value — a call, so the import line does not match. */
		calendar: 'parseDate(',
		/** The searchable selects' empty state. */
		combobox: 'No matches',
	},
] as const

/**
 * A kit root must tree-shake: a component is exported from its own block, never through the module
 * that assembles the prebuilt bundle, and that bundle is built so a bundler can drop it. Each
 * absence is read against a control that shows the same marker present when the import does reach
 * it — without one, a marker that no longer exists would satisfy the absence.
 */
describe.each(FORM_KITS)('$name root', ({ entry, calendar, combobox }) => {
	it('reaches the calendar through DateField (control)', async () => {
		expect(await bundledCodeOf(entry, ['DateField'])).toContain(calendar)
	})

	it('reaches the schema renderer through SchemaForm (control)', async () => {
		expect(await bundledCodeOf(entry, ['SchemaForm'])).toContain(SCHEMA_MARKER)
	})

	it('a one-field form pulls no calendar and no schema renderer', async () => {
		const code = await bundledCodeOf(entry, ONE_FIELD_FORM)

		expect(code).not.toContain(calendar)
		expect(code).not.toContain(SCHEMA_MARKER)
	})

	it('reaches the combobox through SelectField (control)', async () => {
		expect(await bundledCodeOf(entry, ['SelectField'])).toContain(combobox)
	})

	it('a one-field form pulls no combobox', async () => {
		expect(await bundledCodeOf(entry, ONE_FIELD_FORM)).not.toContain(combobox)
	})

	it('the prebuilt Form pulls no schema renderer', async () => {
		expect(await bundledCodeOf(entry, ['Form'])).not.toContain(SCHEMA_MARKER)
	})

	/**
	 * Under 60% rather than half: every form instance carries `form.Steps` / `form.Step`, so their code
	 * is in each `createForm` bundle whether a form has steps or not — the members were kept on the
	 * instance, as `form.Array` is, for their typing. Measured when they landed: a one-field form was
	 * 0.49 of the shadcn root and 0.54 of the HeroUI one. The calendar, combobox and schema renderer
	 * absences above are what keeps the root shaking; this ratio only catches a wholesale regression.
	 */
	it('a one-field form costs well under the whole root', async () => {
		const [narrow, everything] = await Promise.all([bundledCodeOf(entry, ONE_FIELD_FORM), bundledCodeOf(entry)])

		expect(narrow.length).toBeLessThan(everything.length * ONE_FIELD_SHARE)
	})
})

it('keeps the overlay root independent of kit adapters', async () => {
	const entry = entryOf('overlay/react')
	expect(await entryPointsPulledBy(entry)).toEqual(['@ez-kit/overlay-react', '@ez-kit/store-core', '@ez-kit/zu-store'])
	const code = await bundledCodeOf(entry)
	expect(code).not.toMatch(/@heroui\/react|radix-ui|vaul|useOverlay(?:Modal|Drawer|Dialog)Props/)
})

describe.each(PACKAGES)('$name', ({ entry, shakeable, cases }) => {
	it.each(cases)('importing $imports pulls in $pulls', async ({ imports, pulls }) => {
		expect(await entryPointsPulledBy(entry, imports)).toEqual([...pulls].sort())
	})

	// Without this, a case's set would also be satisfied by a bundle that resolved nothing at all.
	it('reaches every shakeable entry point when the whole surface is imported', async () => {
		const everything = await entryPointsPulledBy(entry)

		expect(shakeable.filter((entryPoint) => !everything.includes(entryPoint))).toEqual([])
	})
})

it.each(['zu-store', 'va-store'])('keeps snapshot persistence on the %s persist subpath', async (binding) => {
	expect(await entryPointsPulledBy(entryOf(binding))).not.toContain('@ez-kit/store-persist')
	expect(await entryPointsPulledBy(subpathEntryOf(binding, 'persist/index.js'), ['persist'])).toContain(
		'@ez-kit/store-persist',
	)
})

/**
 * The drag library never reaches a kit root.
 *
 * A kit root is "everything by construction" — `data-grid.tsx` binds every component group and
 * every feature — so the one thing that must *not* be everything is the optional peer. An import
 * of `./dnd` from the kit's `index.ts` or `data-grid.tsx` would make `@dnd-kit/react` a required
 * install for every existing consumer, and nothing else in the build would object: the package
 * would compile, the types would resolve, and the breakage would surface in someone's fresh
 * install.
 *
 * Asked with {@link bundledCodeOf} rather than {@link entryPointsPulledBy}, and the reason is the
 * `workspaceOnly` plugin: it externalises every non-`@ez-kit/` specifier, so a drag library can
 * never appear in a `pulls` set, and `entryPointOf` folds `dist/dnd.js` onto the bare package name
 * besides. The flip side of that same fact is what makes this work — an externalised import
 * survives in the output text as a literal `from "@dnd-kit/react"`, which is the string matched.
 *
 * **The root case bundles the whole surface, not one export, and that is load-bearing.** Both
 * weaker forms were tried against a real leak — `export { adapter } from './dnd'` added to the
 * kit's `index.ts` — and both passed it:
 *
 * - `bundledCodeOf(KIT_ROOT, ['DataGrid'])` passes because esbuild shakes the unreferenced
 *   `adapter` out again. True, and not the question: the hazard is that the package *names* the
 *   peer at all.
 * - Grepping `dist/index.js` and `dist/index.d.ts` passes because `splitting: true` puts the
 *   import in a shared chunk. Grepping every `dist` file does not discriminate either — a chunk
 *   names the library in the clean build too, since that is where the adapter's own code lives.
 *
 * Reachability from the root's full surface is the property that actually differs, so that is what
 * is asserted.
 */
describe.each(['react', 'heroui', 'shadcn'])('@ez-kit/data-grid-%s and the optional drag peer', (kit) => {
	const DND_ENTRY = subpathEntryOf(`data-grid/react/${kit}`, kit === 'react' ? 'dnd-kit/index.js' : 'dnd.js')
	const DRAG_LIBRARY = '@dnd-kit'

	/*
	 * Every published entry, not only the root. The kit ships sixteen, and a `./dnd` import added to
	 * a block that one of them reaches but the root's own surface does not would otherwise pass —
	 * `./core` and `./visibility` are the plausible places for a drag handle to land in a later
	 * phase. Read from the manifest rather than listed here, so a new subpath is covered the day it
	 * is added instead of the day someone remembers this file.
	 */
	const KIT_ENTRIES = Object.entries(
		(
			JSON.parse(readFileSync(resolve(REPO_ROOT, `packages/data-grid/react/${kit}/package.json`), 'utf8')) as {
				exports: Record<string, { import?: string } | string>
			}
		).exports,
	)
		.filter(
			([subpath, target]) =>
				subpath !== './dnd' && subpath !== './dnd-kit' && typeof target === 'object' && target.import,
		)
		.map(
			([subpath, target]) =>
				[
					subpath,
					resolve(REPO_ROOT, `packages/data-grid/react/${kit}`, (target as { import: string }).import),
				] as const,
		)

	it.each(KIT_ENTRIES)('does not reach the drag library from %s', async (_subpath, entry) => {
		const code = await bundledCodeOf(entry)

		expect(code).not.toContain(DRAG_LIBRARY)
	})

	/*
	 * The positive control. Without it the assertion above passes for the wrong reason — a typo'd
	 * entry path bundles nothing and contains no drag library either.
	 */
	it('does reach it from the ./dnd subpath', async () => {
		const code = await bundledCodeOf(DND_ENTRY, ['adapter'])

		expect(code).toContain(DRAG_LIBRARY)
		expect(code).not.toContain('allDataGridFeatures')
		expect(code).not.toContain('filter-panel')
		expect(code).not.toContain('@heroui/react')
		expect(code).not.toContain('lucide-react')
	})

	/*
	 * `@dnd-kit/react/sortable` is a *subpath* specifier, which a bare-string `external` in the
	 * kit's tsup config would not match — the sortable half of the library would be inlined into
	 * `dist/dnd.js`, turning an optional peer into a vendored copy. The build uses a regex; this is
	 * what says so from the outside.
	 */
	it('externalises the drag library rather than inlining it', async () => {
		const code = await bundledCodeOf(DND_ENTRY, ['adapter'])

		expect(code).toContain('@dnd-kit/react/sortable')
		// esbuild emits a class as `var Sortable = class extends …`, so a bare `class Sortable`
		// pattern would never match and this assertion would pass on an inlined library too.
		expect(code).not.toMatch(/(?:var|const|let)\s+Sortable\s*=\s*class|class\s+Sortable\b/)
	})
})

it('classifies the dedicated shared adapter entry without the grid compound', async () => {
	const entry = subpathEntryOf('data-grid/react/react', 'dnd-kit/index.js')
	expect(await entryPointsPulledBy(entry, ['adapter'])).toEqual([
		'@ez-kit/data-grid-core',
		'@ez-kit/data-grid-react',
		'@ez-kit/data-grid-react/dnd-kit',
	])
	const code = await bundledCodeOf(entry, ['adapter'])
	expect(code).not.toContain('filter-panel')
	expect(code).not.toContain(EDITING_MARKER)
})
