import { GridMenuIcon } from '@ez-kit/data-grid-core'
import { Fragment, useMemo } from 'react'

import { ItemsSourceSlot, useItemsLists } from '../items-source'
import { GridMenuVariant, toMenuSections } from '../menu'
import { useDataGridSelector } from '../use-data-grid-selector'
import { shallow } from '../utils/shallow-equal'

import { activePresetId, presetValue } from './date-presets'
import { FilterEditor, filterName, resolveFilter } from './filter-model'
import { FilterTextInput } from './filter-text-input'
import { flexRender } from './flex-render'
import { configWithItems, fieldItemsProps } from './items-view'
import { useFilterInput } from './use-filter-input'
import { VisuallyHiddenLabel } from './visually-hidden'

import type { CellTypeRegistry } from '../cell-types-context'
import type { ItemsLists, ItemsMeta } from '../items-source'
import type { GridMenuProps } from '../menu'
import type {
	DataTable,
	ErasedRow,
	GridFeatures,
	BetweenInputProps,
	ClearFilterButtonProps,
	InputProps,
	MultiSelectFilterProps,
	OperatorSelectProps,
} from '../types'
import type { FilterModel, OperatorFilterModel } from './filter-model'
import type { FilterTarget, FilterTargetMeta } from './filter-target'
import type {
	InputComponentProps,
	BetweenValue,
	FieldState,
	GridMessages,
	StructuredFilterValue,
} from '@ez-kit/data-grid-core'
import type { ComponentType, ReactNode } from 'react'

const NO_META: ItemsMeta = {}

/** `config` spread so an absent one stays an absent key. */
function configProp(config: Record<string, unknown> | undefined): { config?: Record<string, unknown> } {
	return config !== undefined ? { config } : {}
}

export type RenderFilterInputArgs<TRow extends object = ErasedRow> = {
	/** The column whose filter control this is. */
	target: FilterTarget
	Input: ComponentType<InputProps>
	cellTypes: CellTypeRegistry
	OperatorSelect: ComponentType<OperatorSelectProps>
	/** The kit's generic menu — the date-preset trigger beside a date filter renders through it. */
	Menu: ComponentType<GridMenuProps>
	/**
	 * The kit's clear button. It serves the toolbar's clear-all and, here, one column's filter —
	 * what it clears is `onClick`'s business, and the label tells the two apart.
	 */
	ClearFilterButton: ComponentType<ClearFilterButtonProps>
	BetweenInput: ComponentType<BetweenInputProps>
	MultiSelectFilter?: ComponentType<MultiSelectFilterProps>
	/**
	 * Table-level configured commit debounce (ms) for text and single-number inputs. `0` = commit on every
	 * keystroke. A column's own `filtering.debounce` overrides it.
	 */
	debounce: number
	/**
	 * The grid's resolved dictionary — the placeholders below come from it, never from a literal
	 * in this module. Required, unlike `table`: a filter input with no placeholder is a worse
	 * stub than one with no draft support.
	 */
	messages: GridMessages
	/**
	 * The live table instance for scalar timing and command cancellation.
	 * Optional so callers and tests that construct a target by hand need not fabricate a table.
	 */
	table?: DataTable<GridFeatures, TRow>
	retainPending?: boolean
	/**
	 * The target's filter model, when the caller already resolved it — the filter panel does, to
	 * hand the same model to a consumer. Resolved here otherwise.
	 */
	model?: FilterModel
}

/**
 * Renders the input(s) for a column filter from its resolved filter model.
 * Two paths:
 *
 * 1. Operator-aware path — when the target has operators, dispatches on the model's `editor`
 *    (`none` → only the OperatorSelect, `between` → BetweenInput, `multiSelect` → the kit's
 *    multi-select, otherwise the column / cell-type / fallback input).
 * 2. Plain path — when there are no operators, uses `filtering.component`,
 *    then the cell-type registry, then a plain text Input.
 *
 * The model is the same one `<DataGrid.FilterPanel>` hands a consumer, which is what keeps a
 * panel built on a kit's own filter controls in step with the header.
 */
export function renderFilterInput<TRow extends object>(args: RenderFilterInputArgs<TRow>): ReactNode {
	// A component rather than a call, so the target's value lists are read by a hook of its own —
	// and only once the control is actually mounted: a header render function that leaves `filter`
	// out, or a panel chip that is closed, starts no hook.
	// Row-erased, like every reader of the table below `<DataGrid>` — see `ErasedRow`.
	return <FilterInput {...(args as unknown as RenderFilterInputArgs)} />
}

function FilterInput(args: RenderFilterInputArgs) {
	// A supplied model is owned by its producer (the filter panel). Otherwise the mounted
	// control observes its target, including facets changed by another column's filter.
	return args.table !== undefined && args.model === undefined ? (
		<LiveFilterInput
			{...args}
			table={args.table}
		/>
	) : (
		<FilterInputWithLists {...args} />
	)
}

function LiveFilterInput(args: RenderFilterInputArgs & { table: DataTable<GridFeatures, ErasedRow> }) {
	const { target } = args
	const { value, facets, index } = useDataGridSelector(
		args.table,
		() => ({
			value: target.getValue(),
			facets: target.meta.filtering?.faceted === true ? target.facetedValues() : undefined,
			index: target.facetedIndex?.(),
		}),
		{ compare: shallow },
	)
	return (
		<FilterInputWithLists
			{...args}
			target={{
				...target,
				getValue: () => value,
				facetedValues: () => facets,
				facetedIndex: () => index,
			}}
		/>
	)
}

function FilterInputWithLists(args: RenderFilterInputArgs) {
	// A target that already carries its lists — the filter panel reads them for every target at
	// once — is not subscribed a second time: its meta is withheld from the read.
	const subscribed = useItemsLists(
		args.target.id,
		args.target.lists ? NO_META : args.target.meta,
		ItemsSourceSlot.Filtering,
	)
	const target = args.target.lists ? args.target : { ...args.target, lists: subscribed }
	const model =
		args.model ??
		resolveFilter(target, { messages: args.messages, tableDebounce: args.debounce, cellTypes: args.cellTypes })
	if (model.editor === FilterEditor.Text || model.editor === FilterEditor.Number) {
		return (
			<ScalarFilterInput
				{...args}
				target={target}
				model={model}
			/>
		)
	}
	return renderFilterControl({ ...args, target, model })
}

/** Standard registry renderers and fallback controls use the same scalar commit boundary. */
function ScalarFilterInput(args: RenderFilterInputArgs & { model: FilterModel }) {
	const { target, table, model } = args
	const definition = args.cellTypes[target.meta.cell?.type ?? '']
	const renderer = definition?.filtering ?? definition?.editing ?? args.Input
	const operator = model.hasOperators ? model.operator : undefined
	const context = useMemo(
		() => ({ id: target.id, editor: model.editor, renderer, operator }),
		[target.id, model.editor, renderer, operator],
	)
	const input = useFilterInput({
		value: model.hasOperators ? model.value?.value : target.getValue(),
		onCommit: (value: unknown) => {
			target.setValue(model.hasOperators ? { operator: model.operator, value } : value)
		},
		debounce: table?.options.draft === true ? 0 : model.debounce,
		context,
		table,
		scope: { axis: 'columnFilters', id: target.id },
		retainPending: args.retainPending ?? false,
		read: () => {
			const value = target.getValue()
			return model.hasOperators ? (value as StructuredFilterValue | undefined)?.value : value
		},
	})
	return (
		<Fragment key={model.editor === FilterEditor.Number ? input.version : target.id}>
			{renderFilterControl({ ...args, input })}
		</Fragment>
	)
}

type ScalarInput = { value: unknown; onChange: (value: unknown) => void }

function renderFilterControl<TRow extends object>({
	target,
	Input,
	cellTypes,
	OperatorSelect,
	Menu,
	ClearFilterButton,
	BetweenInput,
	MultiSelectFilter,
	messages,
	model,
	input,
}: RenderFilterInputArgs<TRow> & { model: FilterModel; input?: ScalarInput }): ReactNode {
	const { meta } = target
	const filteringMeta = meta.filtering
	const lists = target.lists ?? { options: undefined, labels: undefined }

	/**
	 * The control's accessible name, and the id a `<label htmlFor>` binds it by.
	 *
	 * One name for every branch below, from `messages.filtering.placeholder`: "Filter <column>" is
	 * what the control is, whichever operator is current. Without it the
	 * filter inputs are anonymous — axe reports `label` (critical) on every filtered column, in
	 * both kits.
	 *
	 * Two routes, because the branches render two different kinds of control. A cell type's own
	 * component is the kit's, and only some of them forward `aria-label` — but every one honours
	 * `FieldState.id`, so those get the visually-hidden `<label htmlFor>`. The fallback text input
	 * goes through the kit's `core.Input`, which is `InputHTMLAttributes<HTMLInputElement>`, so
	 * that one takes the attribute directly and needs no label element.
	 */
	const fieldId = `filter-${target.id}`
	const fieldName = filterName(target, messages)
	// What an empty control shows: the target's `filtering.placeholder` hint, else the name. Never
	// the name itself — an author's "10 digits" is not what a screen reader should call the field.
	const fieldPlaceholder = model.placeholder
	const fieldLabel = <VisuallyHiddenLabel htmlFor={fieldId}>{fieldName}</VisuallyHiddenLabel>

	// ── operator-aware path ────────────────────────────────────────────────
	if (filteringMeta && model.hasOperators) {
		return renderOperatorFilter({
			model,
			lists,
			meta,
			filteringMeta,
			Input,
			cellTypes,
			OperatorSelect,
			Menu,
			ClearFilterButton,
			BetweenInput,
			MultiSelectFilter,
			messages,
			fieldId,
			fieldName,
			fieldPlaceholder,
			fieldLabel,
			input,
		})
	}

	// ── plain filter path (no operators) ──────────────────────────────────
	const filterValue = input ? input.value : target.getValue()
	const onChange = input?.onChange ?? target.setValue

	if (filteringMeta !== undefined) {
		const comp = filteringMeta.component as ((props: InputComponentProps) => ReactNode) | undefined
		if (comp)
			return flexRender(comp, {
				value: filterValue,
				onChange,
				...configProp(configWithItems(meta, ItemsSourceSlot.Filtering, lists.options)),
				placeholder: fieldPlaceholder,
			})
	}

	const plainCellTypeId = meta.cell?.type
	if (plainCellTypeId) {
		const def = cellTypes[plainCellTypeId]
		const comp = def?.filtering ?? def?.editing
		if (comp) {
			const field: FieldState = {
				id: fieldId,
				value: filterValue,
				onChange,
				onBlur: () => {},
				...fieldItemsProps(meta, ItemsSourceSlot.Filtering, lists.options, lists.labels, filterValue),
				placeholder: fieldPlaceholder,
				error: undefined,
				errors: [],
				isValidating: false,
			}
			return (
				<>
					{fieldLabel}
					{flexRender(comp, field)}
				</>
			)
		}
	}

	return (
		<FilterTextInput
			Input={Input}
			placeholder={fieldPlaceholder}
			aria-label={fieldName}
			value={(filterValue ?? '') as string}
			onCommit={onChange}
			debounce={0}
		/>
	)
}

type OperatorFilterArgs = Pick<
	RenderFilterInputArgs,
	'Input' | 'cellTypes' | 'OperatorSelect' | 'Menu' | 'ClearFilterButton' | 'BetweenInput' | 'messages'
> & {
	MultiSelectFilter: ComponentType<MultiSelectFilterProps> | undefined
	model: OperatorFilterModel
	lists: ItemsLists
	meta: FilterTargetMeta
	filteringMeta: NonNullable<FilterTargetMeta['filtering']>
	fieldId: string
	fieldName: string
	fieldPlaceholder: string
	fieldLabel: ReactNode
	input: ScalarInput | undefined
}

/** The operator-aware branch of {@link renderFilterInput}, dispatched on the model's `editor`. */
function renderOperatorFilter({
	model,
	lists,
	meta,
	filteringMeta,
	Input,
	cellTypes,
	OperatorSelect,
	Menu,
	ClearFilterButton,
	BetweenInput,
	MultiSelectFilter,
	messages,
	fieldId,
	fieldName,
	fieldPlaceholder,
	fieldLabel,
	input,
}: OperatorFilterArgs): ReactNode {
	const inputValue = input ? input.value : model.value?.value
	const currentOperatorId = model.operator

	const onValueChange = (value: unknown): void => {
		if (input) input.onChange(value)
		else model.setValue({ operator: currentOperatorId, value })
	}

	// First in the filter's row, before whatever control the operator calls for — never a row of its
	// own under it, which cost every operator column a line of height and left the columns without
	// operators misaligned beside them. The box exists for the kits' stylesheets: it is what keeps
	// the control at its own width while the value control beside it takes the rest.
	const operatorSelect = (
		<div data-slot='filter-operator'>
			<OperatorSelect
				operators={model.operators}
				currentOperatorId={currentOperatorId}
				onChange={(nextOperatorId) => {
					model.setValue(model.nextValueForOperator(nextOperatorId))
				}}
			/>
		</div>
	)

	// An operator that takes no value keeps the row's height: its label stands where the value
	// control would, so switching to "is empty" and back does not make the header jump.
	if (model.editor === FilterEditor.None) {
		const label = model.operators.find((op) => op.id === currentOperatorId)?.label
		return (
			<div data-slot='filter-control'>
				{operatorSelect}
				<span data-slot='filter-operator-label'>{label}</span>
			</div>
		)
	}

	// The presets sit beside whichever control the current operator renders, not inside it:
	// every branch below that takes a value gets them. The model already left out the ones the
	// operator cannot take — a range for a one-date operator, anything for a multi-select.
	const activeId = activePresetId(model.presets, inputValue)
	const activePreset = model.presets.find((preset) => preset.id === activeId)
	const presetMenu =
		model.presets.length > 0 ? (
			<Menu
				variant={GridMenuVariant.Filter}
				triggerIcon={GridMenuIcon.Calendar}
				{...(activePreset ? { triggerLabel: activePreset.label } : {})}
				aria-label={messages.filtering.presetMenu}
				sections={toMenuSections([
					{
						id: 'date-presets',
						items: model.presets.map((preset) => ({
							id: preset.id,
							label: preset.label,
							onAction: () => {
								model.setValue({ operator: currentOperatorId, value: presetValue(preset) })
							},
						})),
					},
				])}
			/>
		) : null

	// Shown only with something to clear. A text or number filter can be emptied by hand, but a
	// date picker and a multi-select cannot — the filter could be changed and never taken off,
	// which on a narrow range leaves the grid empty with no way out of it.
	const clearButton =
		inputValue === undefined || inputValue === '' ? null : (
			<ClearFilterButton
				disabled={false}
				onClick={() => {
					model.setValue(undefined)
				}}
				aria-label={messages.filtering.clear}
			/>
		)

	if (model.editor === FilterEditor.Between) {
		const betweenCfg = model.between
		const betweenType = meta.cell?.type === 'date' ? 'date' : 'number'
		return (
			<div data-slot='filter-control'>
				{operatorSelect}
				<BetweenInput
					value={(inputValue as BetweenValue | undefined) ?? {}}
					onChange={onValueChange}
					type={betweenType}
					{...(betweenCfg?.slider === true ? { slider: true } : {})}
					{...(betweenCfg?.min !== undefined ? { min: betweenCfg.min } : {})}
					{...(betweenCfg?.max !== undefined ? { max: betweenCfg.max } : {})}
					{...(model.config !== undefined ? { config: model.config } : {})}
				/>
				{presetMenu}
				{clearButton}
			</div>
		)
	}

	if (model.editor === FilterEditor.MultiSelect && MultiSelectFilter) {
		const selectedValues = Array.isArray(inputValue) ? (inputValue as string[]) : []
		return (
			<div data-slot='filter-control'>
				{operatorSelect}
				<MultiSelectFilter
					items={model.items}
					selectedValues={selectedValues}
					onChange={onValueChange}
					label={fieldName}
					placeholder={fieldPlaceholder}
					{...(model.itemsLoading ? { itemsLoading: true } : {})}
					{...(model.itemsError !== undefined ? { itemsError: model.itemsError } : {})}
					{...(model.config !== undefined ? { config: model.config } : {})}
				/>
			</div>
		)
	}

	// column-level filtering.component
	const columnFilterInput = filteringMeta.component as ((props: InputComponentProps) => ReactNode) | undefined
	if (columnFilterInput) {
		return (
			<div data-slot='filter-control'>
				{operatorSelect}
				{flexRender(columnFilterInput, {
					value: inputValue,
					onChange: onValueChange,
					...configProp(configWithItems(meta, ItemsSourceSlot.Filtering, lists.options)),
					placeholder: fieldPlaceholder,
				})}
				{presetMenu}
				{clearButton}
			</div>
		)
	}

	// registry by cell type
	const cellTypeId = meta.cell?.type
	if (cellTypeId) {
		const def = cellTypes[cellTypeId]
		const comp = def?.filtering ?? def?.editing
		if (comp) {
			const field: FieldState = {
				id: fieldId,
				value: inputValue,
				onChange: onValueChange,
				onBlur: () => {},
				...fieldItemsProps(meta, ItemsSourceSlot.Filtering, lists.options, lists.labels, inputValue),
				placeholder: fieldPlaceholder,
				error: undefined,
				errors: [],
				isValidating: false,
			}
			return (
				<div data-slot='filter-control'>
					{fieldLabel}
					{operatorSelect}
					{/* Mounted, not called: invoking a renderer as `Comp(props)` smuggles its hooks into
						    this header cell's fiber, and swapping one renderer for another — which is what
						    changing the operator does — reorders them. */}
					{flexRender(comp, field)}
					{presetMenu}
					{clearButton}
				</div>
			)
		}
	}

	return (
		<div data-slot='filter-control'>
			{operatorSelect}
			<FilterTextInput
				Input={Input}
				placeholder={fieldPlaceholder}
				aria-label={fieldName}
				value={(inputValue ?? '') as string}
				onCommit={onValueChange}
				debounce={0}
			/>
			{presetMenu}
			{clearButton}
		</div>
	)
}
