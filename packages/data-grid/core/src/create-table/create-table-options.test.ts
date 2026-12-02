import {
	aggregationFns,
	columnFacetingFeature,
	columnFilteringFeature,
	columnGroupingFeature,
	constructAggregationFn,
	createExpandedRowModel,
	createFacetedRowModel,
	createFacetedUniqueValues,
	createFilteredRowModel,
	createGroupedRowModel,
	createPaginatedRowModel,
	createSortedRowModel,
	filterFns,
	globalFilteringFeature,
	rowAggregationFeature,
	rowExpandingFeature,
	rowPaginationFeature,
	rowSortingFeature,
	sortFns,
	tableFeatures,
} from '@tanstack/table-core'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createColumns } from '../column/create-columns'
import { DEFAULT_PAGE_SIZE } from '../defaults'
import {
	creatingFeature,
	createManualGroupedRowModel,
	deletingFeature,
	draftFeature,
	editingFeature,
	infiniteFeature,
	loadingFeature,
	rowOrderingFeature,
} from '../features/entry'
import { RowActionsPlacement } from '../features/row-actions'
import { defaultOperators } from '../operators/entry'

import { createTable } from './create-table'
import { createTableOptions } from './create-table-options'

import type { StateHandlerTable } from './create-table-options'

type Row = { id: string; name: string; age: number }

const rows: Row[] = [
	{ id: '1', name: 'Ada', age: 36 },
	{ id: '2', name: 'Grace', age: 45 },
]

const columns = createColumns<Row>([{ accessorKey: 'name' }, { accessorKey: 'age' }])

// Carries pagination as well as sorting so the cases below that configure `pagination` do not
// trip the registered-vs-configured guard and spray warnings through the run.
//
// `sortFns` rides along for the reason `filterFns` does below: a sorting table genuinely needs it
// — without it every column's `'auto'` falls back to a plain string compare — so leaving it out
// would make these cases assert two warnings where they mean to assert one.
const features = tableFeatures({
	rowSortingFeature,
	rowPaginationFeature,
	sortedRowModel: createSortedRowModel(),
	paginatedRowModel: createPaginatedRowModel(),
	sortFns,
})

/**
 * Column filtering registered, faceting deliberately not — the silent config the guard covers.
 *
 * `filterFns` rides along in every filtering fixture here because a filtering table genuinely needs
 * it: without it each column's `'auto'` resolves to no comparator and nothing is filtered. Leaving
 * it out would make these cases assert two warnings where they mean to assert one.
 */
const filteringOnly = tableFeatures({
	columnFilteringFeature,
	filteredRowModel: createFilteredRowModel(),
	filterFns,
})

/** Everything faceted filtering needs, so the guard must stay quiet. */
const withFaceting = tableFeatures({
	columnFilteringFeature,
	columnFacetingFeature,
	filteredRowModel: createFilteredRowModel(),
	facetedRowModel: createFacetedRowModel(),
	facetedUniqueValues: createFacetedUniqueValues(),
	filterFns,
})

/**
 * `options` carries no return annotation, so its conditional spreads infer as a union and a key
 * only some members hold cannot be read off it. Whether such a key is there at all is exactly
 * what the gating assertions are about, so they read it through the index signature.
 */
const optionsOf = (resolved: { options: object }): Record<string, unknown> =>
	resolved.options as Record<string, unknown>

/**
 * The three members of a constructed table an `on<Slice>Change` handler touches, faked so the
 * handlers can be exercised without building a real table — which cannot be done in this package
 * yet (`getCoreRowModel is not a function`, the PR-1 baseline).
 *
 * `set` takes the updater function `makeStateUpdater` hands it, exactly as a real atom does.
 */
function fakeTable(initial: Record<string, unknown>): {
	table: StateHandlerTable
	read: () => Record<string, unknown>
} {
	const values: Record<string, unknown> = { ...initial }
	const baseAtoms: Record<string, { get: () => unknown; set: (updater: unknown) => void }> = {}
	const atoms: Record<string, { get: () => unknown }> = {}

	for (const key of Object.keys(values)) {
		baseAtoms[key] = {
			get: () => values[key],
			set: (updater) => {
				values[key] = typeof updater === 'function' ? (updater as (old: unknown) => unknown)(values[key]) : updater
			},
		}
		atoms[key] = { get: () => values[key] }
	}

	return {
		table: {
			options: {},
			baseAtoms,
			atoms,
			_reactivity: {
				batch: (fn) => {
					fn()
				},
			},
			getCoreRowModel: () => ({ rowsById: {} }),
		},
		read: () => values,
	}
}

describe('createTableOptions', () => {
	it('returns no live state wiring — that stays in createTable', () => {
		const { options } = createTableOptions({ features, data: rows, columns })

		expect(options).not.toHaveProperty('state')
		expect(options).not.toHaveProperty('onStateChange')
	})

	it('gates sorting at the table level rather than by attaching a row model', () => {
		const on = createTableOptions({ features, data: rows, columns, sorting: true })
		const off = createTableOptions({ features, data: rows, columns })

		// positive: the resolver produces a usable v9 option object
		expect(on.options.features).toBe(features)
		expect(on.options.data).toBe(rows)
		expect(on.options.columns.map((c) => c.id ?? (c as { accessorKey?: string }).accessorKey)).toEqual(['name', 'age'])
		expect(on.options.initialState).toBeDefined()

		// negative: the row model is a feature slot now, not an option
		expect(on.options).not.toHaveProperty('getSortedRowModel')
		expect(on.options).not.toHaveProperty('getCoreRowModel')
		expect(optionsOf(on).enableSorting).toBeUndefined()
		expect(optionsOf(off).enableSorting).toBe(false)
	})

	it('returns non-TanStack config in `grid`, not in `options`', () => {
		const { options, grid } = createTableOptions({ features, data: rows, columns, direction: 'rtl' })

		expect(grid.direction).toBe('rtl')
		expect(grid.rowActions.placement).toBe(RowActionsPlacement.Inline)
		expect(options).not.toHaveProperty('rowActions')
		expect(options).not.toHaveProperty('virtualization')
		expect(options).not.toHaveProperty('pinning')
		// `columnResizeDirection` is an option of `columnResizingFeature` and does not exist
		// without it, so the grid's own direction travels in `grid`, not in `options`.
		expect(options).not.toHaveProperty('columnResizeDirection')
	})

	it('puts the named comparator registry in the feature set, not in the options bag', () => {
		// A set of its own, without `sortFns`, so the merged result is exactly what `sorting.fns`
		// contributed and the last assertion has something to be about. The shared `features`
		// fixture carries the stock bag.
		const noSortFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
		const byLength = vi.fn()
		const { options } = createTableOptions({
			features: noSortFns,
			data: rows,
			columns,
			sorting: { fns: { byLength } },
		})

		expect(options).not.toHaveProperty('sortFns')
		expect((options.features as { sortFns?: Record<string, unknown> }).sortFns).toEqual({ byLength })
		// the consumer's own set is left untouched
		expect(noSortFns).not.toHaveProperty('sortFns')
	})

	it('seeds pagination with the default page size, in `options.initialState`', () => {
		const { options } = createTableOptions({ features, data: rows, columns, pagination: true })

		expect(options.initialState.pagination?.pageSize).toBe(DEFAULT_PAGE_SIZE)
	})

	it('reports the draft flag from config', () => {
		const plain = createTableOptions({ features, data: rows, columns })
		const drafted = createTableOptions({
			features,
			data: rows,
			columns,
			sorting: { manual: true },
			draft: true,
		})

		expect(plain.deferred).toBe(false)
		expect(drafted.deferred).toBe(true)
	})

	it('builds an on<Slice>Change option per configured callback, without calling it', () => {
		const onSort = vi.fn()
		const { bindStateHandlers } = createTableOptions({
			features,
			data: rows,
			columns,
			sorting: { onChange: onSort },
		})

		const { table } = fakeTable({ sorting: [] })
		const handlers = bindStateHandlers(table)

		expect(handlers.onSortingChange).toBeTypeOf('function')
		// A slice nobody configured keeps v9's built-in writer.
		expect(handlers).not.toHaveProperty('onPaginationChange')
		expect(onSort).not.toHaveBeenCalled()
	})

	it('writes the slice itself before calling the consumer back', () => {
		const onSort = vi.fn()
		const { bindStateHandlers } = createTableOptions({
			features,
			data: rows,
			columns,
			sorting: { onChange: onSort },
		})

		const { table, read } = fakeTable({ sorting: [] })
		const next = [{ id: 'name', desc: true }]
		bindStateHandlers(table).onSortingChange?.(next)

		// Supplying the option replaces v9's built-in writer, so a handler that only forwarded
		// would leave the state untouched and the feature dead.
		expect(read().sorting).toBe(next)
		expect(onSort).toHaveBeenCalledWith(next)
	})

	it('enforces the column invariants on every pinning write, callback or not', () => {
		const pinned = createColumns<Row>([{ accessorKey: 'name', pinning: 'start' }, { accessorKey: 'age' }])
		const { bindStateHandlers } = createTableOptions({ features, data: rows, columns: pinned, pinning: true })

		const { table, read } = fakeTable({ columnPinning: { start: ['name'], end: [] } })
		// The user cannot reach this state through the UI — the column menu hides the pin
		// section for a statically pinned column — but a programmatic write can.
		bindStateHandlers(table).onColumnPinningChange?.({ start: [], end: [] })

		// `name` is restored because it is statically pinned; `__actions__` because row pinning
		// mounted the actions column, and a system column's pin is an invariant too.
		expect(read().columnPinning).toEqual({ start: ['name'], end: ['__actions__'] })
	})

	it('is pure — two calls with the same config agree on every resolved flag', () => {
		const config = { features, data: rows, columns, sorting: true, pagination: true } as const
		const a = createTableOptions({ ...config })
		const b = createTableOptions({ ...config })

		expect(a.options.enableColumnResizing).toBe(b.options.enableColumnResizing)
		expect(a.options.enableRowSelection).toBe(b.options.enableRowSelection)
		expect(a.options.initialState.pagination).toEqual(b.options.initialState.pagination)
		expect(a.deferred).toBe(b.deferred)
	})

	describe('the registered-vs-configured guard', () => {
		afterEach(() => {
			vi.restoreAllMocks()
		})

		const warnings = (): string[] => {
			const spy = vi.mocked(console.warn)
			return spy.mock.calls.map((call) => String(call[0]))
		}

		it('warns when faceted filtering is configured but its feature set members are missing', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: filteringOnly, data: rows, columns, filtering: { faceted: true } })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`columnFacetingFeature`, `facetedRowModel`, `facetedUniqueValues`')
			expect(warnings()[0]).toContain('has no effect')
		})

		it('warns when a single column asks for facets and the table does not', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// The case that used to attach the row models on the column's behalf, and is now
			// silent: one column opting in is enough to need the slots.
			const faceted = createColumns<Row>([
				{ accessorKey: 'name', filtering: { faceted: true } },
				{ accessorKey: 'age' },
			])
			createTableOptions({ features: filteringOnly, data: rows, columns: faceted, filtering: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`columnFacetingFeature`')
		})

		it('names only the members that are actually missing', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const partial = tableFeatures({
				columnFilteringFeature,
				columnFacetingFeature,
				filteredRowModel: createFilteredRowModel(),
				facetedRowModel: createFacetedRowModel(),
				filterFns,
			})
			createTableOptions({ features: partial, data: rows, columns, filtering: { faceted: true } })

			expect(warnings()[0]).toContain('`facetedUniqueValues` is not in `features`')
			expect(warnings()[0]).not.toContain('`columnFacetingFeature`')
		})

		it('warns once that facets count only the loaded rows under server filtering', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: withFaceting, data: rows, columns, filtering: { manual: true, faceted: true } })
			createTableOptions({ features: withFaceting, data: rows, columns, filtering: { manual: true, faceted: true } })

			const facetWarnings = warnings().filter((message) => message.includes('`filtering.manual'))
			expect(facetWarnings).toHaveLength(1)
			expect(facetWarnings[0]).toContain('`filtering.faceted`')
			expect(facetWarnings[0]).toContain('`useItems`')
		})

		it('does not warn about facets on a client-filtered grid', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: withFaceting, data: rows, columns, filtering: { faceted: true } })

			expect(warnings().filter((message) => message.includes('`filtering.manual'))).toHaveLength(0)
		})

		it('stays quiet when every faceted member is registered', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: withFaceting, data: rows, columns, filtering: { faceted: true } })

			expect(warnings()).toHaveLength(0)
		})

		// `filterFns` is the third guarded slot. Unlike the other two it is not gated on an option
		// being *enabled* but on that option resolving to a filter-function **name** rather than a
		// function — so each of its two conditions needs its own positive, and each needs a
		// negative where the same config resolves a function and must stay quiet.
		it('warns when a plain column filters and `filterFns` is missing', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ columnFilteringFeature, filteredRowModel: createFilteredRowModel() })
			createTableOptions({ features: noFns, data: rows, columns, filtering: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('a column filter')
			expect(warnings()[0]).toContain('`filterFns` is not in `features`')
			expect(warnings()[0]).toContain('no row is ever filtered out')
		})

		it('stays quiet when every column resolved an operator dispatcher', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// `mapColumns` gives a column with operators an inline `filterFn`, so no name is
			// resolved and the slot is genuinely not needed. A guard that fired here would be
			// telling the consumer to register something their table never reads.
			const noFns = tableFeatures({ columnFilteringFeature, filteredRowModel: createFilteredRowModel() })
			createTableOptions({
				features: noFns,
				operators: defaultOperators,
				data: rows,
				columns,
				filtering: { operators: true },
			})

			expect(warnings()).toHaveLength(0)
		})

		it('warns when global search falls back to the `includesString` name', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({
				columnFilteringFeature,
				globalFilteringFeature,
				filteredRowModel: createFilteredRowModel(),
			})
			createTableOptions({ features: noFns, data: rows, columns, globalFiltering: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`globalFiltering`')
			expect(warnings()[0]).toContain('`filterFns` is not in `features`')
		})

		it('stays quiet when global search was given an inline function', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({
				columnFilteringFeature,
				globalFilteringFeature,
				filteredRowModel: createFilteredRowModel(),
			})
			createTableOptions({
				features: noFns,
				data: rows,
				columns,
				globalFiltering: { fn: (() => true) as never },
			})

			expect(warnings()).toHaveLength(0)
		})

		it('names both axes in one warning when both resolve a name', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({
				columnFilteringFeature,
				globalFilteringFeature,
				filteredRowModel: createFilteredRowModel(),
			})
			createTableOptions({ features: noFns, data: rows, columns, filtering: true, globalFiltering: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('a column filter and `globalFiltering`')
		})

		it('stays quiet when `filterFns` is registered', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const complete = tableFeatures({
				columnFilteringFeature,
				globalFilteringFeature,
				filteredRowModel: createFilteredRowModel(),
				filterFns,
			})
			createTableOptions({ features: complete, data: rows, columns, filtering: true, globalFiltering: true })

			expect(warnings()).toHaveLength(0)
		})

		// `sortFns` is the fourth guarded slot, and the sorting mirror of `filterFns`. Its
		// condition is wider than "a column named a comparator": `'auto'` — what a column with no
		// `sorting.fn` carries — is a name too, and resolves through the same slot. A 10 000-row
		// example is what made the missing registry visible; below ~10 rows a plain string compare
		// and `alphanumeric` agree.
		it('warns when a plain accessor column sorts and `sortFns` is missing', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
			createTableOptions({ features: noFns, data: rows, columns, sorting: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`sorting` is configured')
			expect(warnings()[0]).toContain('`sortFns` is not in `features`')
			expect(warnings()[0]).toContain('plain string compare')
		})

		it('warns when a column names a comparator and `sortFns` is missing', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
			const named = createColumns<Row>([{ accessorKey: 'name', sorting: { fn: 'alphanumeric' } }])
			createTableOptions({ features: noFns, data: rows, columns: named, sorting: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`sortFns` is not in `features`')
		})

		it('stays quiet when every sortable column was given an inline comparator', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// An inline function is taken as-is by `column_getSortFn`, so no name is resolved and
			// the slot is genuinely not needed.
			const noFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
			const inline = createColumns<Row>([
				{ accessorKey: 'name', sorting: { fn: () => 0 } },
				{ accessorKey: 'age', sorting: { fn: () => 0 } },
			])
			createTableOptions({ features: noFns, data: rows, columns: inline, sorting: true })

			expect(warnings()).toHaveLength(0)
		})

		it('stays quiet when `sorting.fns` answers every name the columns use', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// `sorting.fns` is merged into the feature set, so these names resolve without the
			// consumer registering `sortFns` themselves.
			const noFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
			const named = createColumns<Row>([
				{ accessorKey: 'name', sorting: { fn: 'byLength' } },
				{ accessorKey: 'age', sorting: { fn: 'byLength' } },
			])
			createTableOptions({
				features: noFns,
				data: rows,
				columns: named,
				sorting: { fns: { byLength: vi.fn() } },
			})

			expect(warnings()).toHaveLength(0)
		})

		it('stays quiet when every column opted out of sorting', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
			const unsortable = createColumns<Row>([
				{ accessorKey: 'name', sorting: false },
				{ accessorKey: 'age', sorting: false },
			])
			createTableOptions({ features: noFns, data: rows, columns: unsortable, sorting: true })

			expect(warnings()).toHaveLength(0)
		})

		it('stays quiet under manual sorting, which resolves no comparator at all', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })
			createTableOptions({ features: noFns, data: rows, columns, sorting: { manual: true } })

			expect(warnings()).toHaveLength(0)
		})

		it('stays quiet when `sortFns` is registered', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features, data: rows, columns, sorting: true })

			expect(warnings()).toHaveLength(0)
		})

		it('warns when a column names an aggregation and `aggregationFns` is absent', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ rowAggregationFeature })
			const totalled = createColumns<Row>([{ accessorKey: 'name' }, { accessorKey: 'age', aggregation: 'sum' }])
			createTableOptions({ features: noFns, data: rows, columns: totalled })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`aggregationFns` is not in `features`')
		})

		it('warns without grouping — the footer grand total resolves the same registry', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// No `columnGroupingFeature`, no grouped row model, no `grouping` config. This is the
			// configuration the two features were split apart to serve, and it needs the slot
			// exactly as much as a grouped one does.
			const noFns = tableFeatures({ rowAggregationFeature })
			const totalled = createColumns<Row>([{ accessorKey: 'age', aggregation: 'sum' }])
			createTableOptions({ features: noFns, data: rows, columns: totalled })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`aggregationFns` is not in `features`')
		})

		it('stays quiet for an inline aggregation definition, which resolves no name', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const noFns = tableFeatures({ rowAggregationFeature })
			const inline = createColumns<Row>([
				{ accessorKey: 'age', aggregation: { fn: constructAggregationFn({ aggregate: () => 0 }) } },
			])
			createTableOptions({ features: noFns, data: rows, columns: inline })

			expect(warnings()).toHaveLength(0)
		})

		it('stays quiet when no column asks to be aggregated', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: tableFeatures({ rowAggregationFeature }), data: rows, columns })

			expect(warnings()).toHaveLength(0)
		})

		it('warns when a column is aggregated and `rowAggregationFeature` is absent', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// Two independent gaps again: the feature that would total is absent, and so is the
			// registry the name resolves through.
			const totalled = createColumns<Row>([{ accessorKey: 'age', aggregation: 'sum' }])
			createTableOptions({ features: tableFeatures({}), data: rows, columns: totalled })

			expect(warnings()).toHaveLength(2)
			expect(warnings()[0]).toContain("`a column's `aggregation`` is configured, but `rowAggregationFeature`")
			expect(warnings()[1]).toContain('`aggregationFns` is not in `features`')
		})

		it('warns when `grouping` is configured and `columnGroupingFeature` is absent', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: tableFeatures({}), data: rows, columns, grouping: true })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`grouping` is configured, but `columnGroupingFeature` is not in `features`')
		})

		it('still warns for a top-level option whose feature is absent', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features: filteringOnly, data: rows, columns, sorting: true })

			// Two independent gaps, two sentences: the feature that would sort is absent, and so
			// is the registry the comparators resolve through. Neither implies the other — a set
			// can carry `rowSortingFeature` without `sortFns`, which is the commoner mistake.
			expect(warnings()).toHaveLength(2)
			expect(warnings()[0]).toContain('`sorting` is configured, but `rowSortingFeature` is not in `features`')
			expect(warnings()[1]).toContain('`sortFns` is not in `features`')
		})

		// ── the grid's own features ──────────────────────────────────────────
		// Under v9 a feature left out of `tableFeatures({…})` contributes no state slice and no
		// table API, so every one of these configs used to produce a grid missing the thing it
		// asked for, with no diagnostic. `creating` and `editing` are plain `REQUIRED_FEATURE`
		// entries; the other three need a predicate, which is what CONDITIONAL_REQUIRED_FEATURES
		// and the second guard are for.

		it.each([
			['creating', { creating: { onSave: () => Promise.resolve() } }, 'creatingFeature'],
			['editing', { editing: { onSave: () => Promise.resolve() } }, 'editingFeature'],
			['deleting', { deleting: { onDelete: () => undefined } }, 'deletingFeature'],
			// `sorting: { manual: true }` is the prerequisite `draft` throws without, not part of
			// what is being asserted — `features` already carries `rowSortingFeature`, so it trips
			// no other entry.
			['draft', { draft: true, sorting: { manual: true } }, 'draftFeature'],
			['ordering.row', { ordering: { row: true } }, 'rowOrderingFeature'],
			["pagination.mode: 'infinite'", { pagination: { mode: 'infinite' } }, 'infiniteFeature'],
			['initialState.loading', { initialState: { loading: { isPending: true } } }, 'loadingFeature'],
		] as const)('warns that the config asking for `%s` needs its feature', (option, extra, feature) => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			// `features` carries pagination and sorting, so the `pagination.mode` case does not
			// also trip the `pagination` → `rowPaginationFeature` entry and muddy the count.
			createTableOptions({ features, data: rows, columns, ...extra } as Parameters<typeof createTableOptions>[0])

			const named = warnings().filter((w) => w.includes(`\`${feature}\` is not in \`features\``))
			expect(named).toHaveLength(1)
			expect(named[0]).toContain(`\`${option}\` is configured`)
		})

		it('warns for an external `atoms.loading` with no `loadingFeature`', () => {
			// The second of loading's two asks. The slice is fully user-owned, so supplying the
			// atom *is* the configuration — there is no `loading` key on TableConfig to key it by.
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features, data: rows, columns }, {
				atoms: { loading: { get: () => undefined, set: () => undefined } },
			} as unknown as Parameters<typeof createTableOptions>[1])

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('`atoms.loading` is configured, but `loadingFeature` is not in `features`')
		})

		it('does not demand `rowOrderingFeature` from a grid that only reorders columns', () => {
			// The false positive that keeps `ordering` out of REQUIRED_FEATURE: a bare
			// `ordering: true` means columns only, so keying the whole option by the row feature
			// would fire on the commonest configuration.
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			createTableOptions({ features, data: rows, columns, ordering: true })
			createTableOptions({ features, data: rows, columns, ordering: { column: true } })

			expect(warnings()).toHaveLength(0)
		})

		it('stays silent when every grid-own feature the config asks for is registered', () => {
			// The half that stops all six from being guards that always fire. Same config as the
			// six cases above, in one table, with the features present.
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const complete = tableFeatures({
				rowSortingFeature,
				rowPaginationFeature,
				sortedRowModel: createSortedRowModel(),
				sortFns,
				// Registered beside infinite mode on purpose: the mode turns slicing off with
				// `manualPagination`, so the model is legal here and must not be warned about.
				paginatedRowModel: createPaginatedRowModel(),
				creatingFeature,
				editingFeature,
				deletingFeature,
				rowOrderingFeature,
				infiniteFeature,
				loadingFeature,
				draftFeature,
			})

			createTableOptions(
				{
					features: complete,
					data: rows,
					columns,
					creating: { onSave: () => Promise.resolve() },
					editing: { onSave: () => Promise.resolve() },
					draft: true,
					sorting: { manual: true },
					deleting: { onDelete: () => undefined },
					ordering: { row: true },
					pagination: { mode: 'infinite' },
					initialState: { loading: { isPending: true, isFetching: false, isError: false, error: null } },
				} as Parameters<typeof createTableOptions>[0],
				{ atoms: { loading: { get: () => undefined, set: () => undefined } } } as unknown as Parameters<
					typeof createTableOptions
				>[1],
			)

			expect(warnings()).toHaveLength(0)
		})
	})

	describe('aggregation config warnings', () => {
		afterEach(() => {
			vi.restoreAllMocks()
		})

		const warnings = (): string[] => {
			const spy = vi.mocked(console.warn)
			return spy.mock.calls.map((call) => String(call[0]))
		}

		// `rowAggregationFeature` alone would trip the `aggregationFns`-missing warning tested above
		// for every case here, since each column names its aggregation by string. `aggregationFns`
		// rides along so these cases assert exactly the warnings under test.
		const AGGREGATION = tableFeatures({ rowAggregationFeature, aggregationFns })

		it('names the column when `manual` is on and no total was supplied for it', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const totalled = createColumns<Row>([{ accessorKey: 'age', aggregation: 'sum' }])
			createTableOptions({
				features: AGGREGATION,
				data: rows,
				columns: totalled,
				aggregation: { manual: true, totals: {} },
			})

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('"age"')
			expect(warnings()[0]).toContain('aggregation.totals')
		})

		it('warns about a total keyed to a column that does not exist', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const totalled = createColumns<Row>([{ accessorKey: 'age', aggregation: 'sum' }])
			createTableOptions({
				features: AGGREGATION,
				data: rows,
				columns: totalled,
				aggregation: { manual: true, totals: { age: 1, revenue: 2 } },
			})

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('"revenue"')
		})

		it('finds an aggregated leaf inside a column group for a legitimate `totals` entry', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const grouped = createColumns<Row>([
				{ id: 'group', header: 'Group', columns: [{ accessorKey: 'age', aggregation: 'sum' }] },
			])
			createTableOptions({
				features: AGGREGATION,
				data: rows,
				columns: grouped,
				aggregation: { manual: true, totals: { age: 1 } },
			})

			expect(warnings()).toHaveLength(0)
		})

		it('names a grouped, aggregated leaf missing its total under `manual`', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const grouped = createColumns<Row>([
				{ id: 'group', header: 'Group', columns: [{ accessorKey: 'age', aggregation: 'sum' }] },
			])
			createTableOptions({
				features: AGGREGATION,
				data: rows,
				columns: grouped,
				aggregation: { manual: true, totals: {} },
			})

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('"age"')
			expect(warnings()[0]).toContain('aggregation.totals')
		})

		it('warns about an aggregation object that names neither a function nor a renderer', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const misconfigured = createColumns<Row>([{ accessorKey: 'age', aggregation: {} }])
			createTableOptions({ features: AGGREGATION, data: rows, columns: misconfigured })

			expect(warnings()).toHaveLength(1)
			expect(warnings()[0]).toContain('neither')
		})

		it('says nothing on a complete config', () => {
			vi.spyOn(console, 'warn').mockImplementation(() => undefined)

			const totalled = createColumns<Row>([{ accessorKey: 'age', aggregation: 'sum' }])
			createTableOptions({
				features: AGGREGATION,
				data: rows,
				columns: totalled,
				aggregation: { manual: true, totals: { age: 1 } },
			})

			expect(warnings()).toHaveLength(0)
		})
	})

	it('throws when draft is on without a manual axis', () => {
		expect(() => createTableOptions({ features, data: rows, columns, draft: true })).toThrow(/manual/)
	})
})

describe('grouped row model vs. grouping config', () => {
	afterEach(() => {
		vi.restoreAllMocks()
	})

	type GroupedRow = { id: string; region: string; amount: number; subRows?: GroupedRow[] }

	const GROUPED_DATA: GroupedRow[] = [{ id: '1', region: 'EMEA', amount: 10 }]
	const GROUPED_COLUMNS = createColumns<GroupedRow>([{ accessorKey: 'region' }, { accessorKey: 'amount' }])

	const GROUPING = tableFeatures({
		columnGroupingFeature,
		groupedRowModel: createGroupedRowModel(),
		rowExpandingFeature,
		expandedRowModel: createExpandedRowModel(),
	})

	it('warns when `grouping.getSubRows` is written but the client model is registered', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

		createTable({
			features: GROUPING, // groupedRowModel: createGroupedRowModel()
			data: GROUPED_DATA,
			columns: GROUPED_COLUMNS,
			grouping: { by: ['region'], getSubRows: (row) => row.subRows },
		})

		expect(warn).toHaveBeenCalledWith(expect.stringContaining('createManualGroupedRowModel'))
	})

	it('warns when the manual model is registered with nothing to read the groups from', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

		createTable({
			features: tableFeatures({
				columnGroupingFeature,
				groupedRowModel: createManualGroupedRowModel(),
				rowExpandingFeature,
				expandedRowModel: createExpandedRowModel(),
			}),
			data: GROUPED_DATA,
			columns: GROUPED_COLUMNS,
			grouping: { by: ['region'] },
		})

		expect(warn).toHaveBeenCalledWith(expect.stringContaining('getSubRows'))
	})

	it('says nothing when the model and the config agree', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

		createTable({
			features: tableFeatures({
				columnGroupingFeature,
				groupedRowModel: createManualGroupedRowModel(),
				rowExpandingFeature,
				expandedRowModel: createExpandedRowModel(),
			}),
			data: GROUPED_DATA,
			columns: GROUPED_COLUMNS,
			grouping: { by: ['region'], getSubRows: (row) => row.subRows },
		})

		expect(warn).not.toHaveBeenCalled()
	})

	it('says nothing for a correctly configured flat-shape grid — adapters, no `getSubRows`', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

		createTable({
			features: tableFeatures({
				columnGroupingFeature,
				groupedRowModel: createManualGroupedRowModel({
					isGroupRow: (row: GroupedRow) => row.subRows === undefined,
				}),
				rowExpandingFeature,
				expandedRowModel: createExpandedRowModel(),
			}),
			data: GROUPED_DATA,
			columns: GROUPED_COLUMNS,
			grouping: { by: ['region'] },
		})

		expect(warn).not.toHaveBeenCalled()
	})
})
