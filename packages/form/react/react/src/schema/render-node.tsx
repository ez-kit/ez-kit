import {
	FORM_FIELD_TYPES,
	FormFieldType,
	isBlockNode,
	isFieldNode,
	resolveSelectOptions,
	resolveText,
	setValueAtPath,
	walkNodes,
} from '@ez-kit/form-core'

import { fieldRenderProps } from '../field-render-props'
import { useOptionSourceParams } from '../options/use-source-params'

import { resolveBlockProps } from './block-props'
import { renderChildren } from './render-children'
import {
	BUILT_IN_SLOT_BY_TYPE,
	isBuiltInFieldType,
	missingBlockMessage,
	missingBuiltInFieldMessage,
	missingCustomFieldMessage,
} from './required-components'
import { useConditionValue } from './use-condition'

import type { ConditionSubscribableForm } from './use-condition'
import type { BindableForm, FieldValue } from '../bindable-form'
import type { FormComponentRegistry, FormComponents, GridSlot } from '../contract'
import type {
	ArrayButtonProps,
	ArrayProps,
	BuiltInFieldComponents,
	FormFieldComponents,
	FormPrimitives,
} from '../field-props'
import type { CustomFieldRegistry } from './registries'
import type {
	AnyArrayNode,
	BlockNode,
	CustomFieldNode,
	FieldNode,
	FormNode,
	LocalizedSelectOption,
	LocalizedText,
	OptionSourceRef,
	OptionValue,
	SelectOption,
	Translate,
} from '@ez-kit/form-core'
import type { ComponentType, ReactNode } from 'react'

/**
 * What `renderNode` needs beyond the node and the bound components.
 *
 * `translate` is a required key typed `Translate | undefined` — not `translate?:` — so a
 * caller who has no translator can still pass `{ translate: undefined }` without tripping
 * `exactOptionalPropertyTypes`; same reason the kit contract types its optional fields the
 * same way (see `FieldRenderProps` in `contract.ts`). `fields` is the same shape: `undefined`
 * when the caller registered none, rather than an empty object forced on every caller.
 */
export type RenderNodeContext = {
	translate: Translate | undefined
	fields: CustomFieldRegistry | undefined
	ArrayButton: ComponentType<ArrayButtonProps> | undefined
	/**
	 * The array entry the nodes below are being rendered for, as an absolute path. `undefined`
	 * at the form root. It is what gives a `./`-prefixed condition its meaning, and it travels
	 * in the context rather than being derived from the node, because a node has no way to know
	 * which entry it is currently standing in.
	 */
	itemPath: string | undefined
}

/**
 * The bundle's `components`, as the renderer reads them: every block resolves its `component`
 * here, and `columns` reaches the kit's `Grid` through its contract key. Separate from `form`
 * (the bound, per-field components attached to the form instance) because none of them carries
 * field state. Every one is optional: a document that needs one nobody passed throws, naming it.
 */
export type LayoutComponents = FormComponents & FormComponentRegistry

export type RenderNodeArgs<TValues> = {
	node: FieldNode<TValues> | CustomFieldNode<TValues, string> | BlockNode<TValues, string> | AnyArrayNode
	/** The bound field components already attached to the form instance — see `createForm`. */
	form: FormFieldComponents<TValues> & Pick<FormPrimitives<TValues>, 'Array'>
	layout: LayoutComponents
	context: RenderNodeContext
	/**
	 * The `Grid.Item` to put a visible node in — set when the parent container lays its children
	 * out on a grid. A hidden node gets no cell at all, so it leaves no hole in the grid.
	 */
	cell?: GridSlot['Item'] | undefined
}

/** Every `type` the `switch` below handles by name, for narrowing a custom field kind away. */
const ARRAY_NODE_TYPE = 'array'
const BLOCK_NODE_TYPE = 'block'
const BUILT_IN_OR_CONTAINER_TYPES: readonly string[] = [...FORM_FIELD_TYPES, BLOCK_NODE_TYPE, ARRAY_NODE_TYPE]

/**
 * `CustomFieldNode<TValues, string>`'s own `type` is a bare `string`, not a literal — a
 * registry key can be anything — so `switch (node.type)` below can never exclude it from any
 * one case the way it excludes `BlockNode` and the array node by their literal `type`.
 * This runtime check does what the discriminant alone cannot: pull a custom (or genuinely
 * unknown) node out of the union *before* the switch, so every case inside it keeps its own
 * node's real shape instead of the whole five-member union.
 */
function isCustomFieldNode<TValues>(
	node: FieldNode<TValues> | CustomFieldNode<TValues, string> | BlockNode<TValues, string> | AnyArrayNode,
): node is CustomFieldNode<TValues, string> {
	return !BUILT_IN_OR_CONTAINER_TYPES.includes(node.type)
}

/**
 * The one place the string/number option-value split needs a cast.
 *
 * A select-like node is a union of a string-valued and a number-valued arm, whose `name` and
 * `options` are correlated by construction (see `SelectMember` in `@ez-kit/form-core`'s
 * `schema.ts`). TypeScript checks a JSX call site against each arm **independently**, so it
 * cannot see that the options being passed came from the same arm as the `name` beside them —
 * a limitation of correlated unions, not a hole in the model. The intersection return type is
 * assignable to either arm, which is exactly the "whichever arm this node is" the compiler
 * cannot express; the correlation itself is still enforced everywhere it is authored.
 */
type CorrelatedOptions = readonly SelectOption[] & readonly SelectOption<number>[]

function correlatedOptions(
	options: readonly LocalizedSelectOption<OptionValue>[],
	translate: Translate | undefined,
): CorrelatedOptions {
	return resolveSelectOptions(options, translate) as CorrelatedOptions
}

/** The two shapes a select-like node's options can arrive in, as one node type to read. */
type OptionBearingNode = {
	options?: readonly LocalizedSelectOption<OptionValue>[] | undefined
	optionsFrom?: string | OptionSourceRef | undefined
}

/**
 * Whichever of `options` / `optionsFrom` the node carries, as the props the field takes.
 *
 * Both keys are optional on the field's props (see `OptionsProps` in `../field-props.ts` for
 * why the mutual exclusion lives at runtime there), so one object spreads cleanly onto either
 * arm of the correlated string/number union. `parseFormSchema` and `OptionsProvision` have
 * already made "both" and "neither" impossible for anything that reaches here.
 */
function nodeOptionsProps(
	node: OptionBearingNode,
	params: Record<string, unknown> | undefined,
	translate: Translate | undefined,
): { options?: CorrelatedOptions; optionsFrom?: string; optionsParams?: Record<string, unknown> } {
	if (node.optionsFrom !== undefined) {
		return {
			optionsFrom: typeof node.optionsFrom === 'string' ? node.optionsFrom : node.optionsFrom.source,
			...(params !== undefined && { optionsParams: params }),
		}
	}
	return { options: correlatedOptions(node.options ?? [], translate) }
}

/** The input attributes a document's field node may carry, as one node type to read. */
type NodeInputAttributes = {
	placeholder?: string | undefined
	inputType?: string | undefined
	rows?: number | undefined
	min?: number | string | undefined
	max?: number | string | undefined
	step?: number | undefined
}

/**
 * The node's input attributes as the kit props they become — `placeholder`, `rows`, `min`, `max`
 * and `step` under their own names, `inputType` as `type` — in the one bag the renderer spreads
 * onto a built-in field.
 *
 * **Typed as nothing, deliberately — a hole in the types until `SchemaForm` is reworked.** The
 * contract no longer names these attributes; each kit declares them on its own components, so no
 * type here can know which of them the registered component accepts. A document has always set
 * exactly these keys, and every kit this package ships declares them, so the renderer keeps
 * handing them over unchecked rather than dropping them. A kit that does not declare one receives
 * it anyway, as it would from any call site that went around the types.
 */
function nodeKitProps(node: NodeInputAttributes): Record<never, never> {
	// The declared return type is the cast: it widens the bag to "no known props" on the way out.
	return {
		...(node.placeholder !== undefined && { placeholder: node.placeholder }),
		...(node.inputType !== undefined && { type: node.inputType }),
		...(node.rows !== undefined && { rows: node.rows }),
		...(node.min !== undefined && { min: node.min }),
		...(node.max !== undefined && { max: node.max }),
		...(node.step !== undefined && { step: node.step }),
	}
}

/**
 * The value a freshly added entry starts from, assembled out of the item subtree's own
 * `defaultValue`s.
 *
 * No `newItem` option on the node, deliberately: a document already states each field's default,
 * and a second place to state it could disagree with the first. The JSX API has no equivalent
 * source to read, which is why `newItem` is a required prop there and absent here.
 *
 * A field with no `defaultValue` contributes no key at all rather than an explicit `undefined`,
 * so an entry looks exactly like one the server would send.
 */
function defaultItemValue(children: readonly FormNode<unknown, string>[]): unknown {
	let item: unknown = {}
	walkNodes({ version: 1, children: [...children] }, (child) => {
		if (!isFieldNode(child)) return
		const { defaultValue } = child
		if (defaultValue === undefined) return
		item = setValueAtPath(item, child.name, defaultValue)
	})
	return item
}

function NativeArrayButton(props: ArrayButtonProps): ReactNode {
	return (
		<button
			type='button'
			{...props}
		/>
	)
}

/** An entry's caption, with its position merged in so a translation may place it. */
function itemLabelAt(label: LocalizedText | undefined, index: number, translate: Translate | undefined): ReactNode {
	if (label === undefined) return null
	if (typeof label === 'string') return label
	return resolveText({ ...label, params: { ...label.params, index } }, translate)
}

/**
 * The single array path of a stand-in value type, used only to spell {@link ErasedArray}.
 */
type ErasedArrayValues = { items: unknown[] }

/**
 * `form.Array` with its item type erased.
 *
 * The JSX component derives the item type from `name` — right for an author writing a literal
 * path, unavailable here: a schema node's `name` is a plain `string` (relative to whatever entry
 * it sits in) and its fresh item is assembled from the node's children at runtime. Pinning the
 * stand-in's one array path gives the rest of the props their real shapes (`newItem: unknown`, a
 * scope over `unknown`) while `name` widens back to `string`.
 */
type ErasedArray = (props: Omit<ArrayProps<ErasedArrayValues, 'items'>, 'name'> & { name: string }) => ReactNode

/**
 * Turn one field or section node into the already-bound kit component for its kind.
 *
 * A **component**, not a plain function, on purpose: it calls `useConditionValue` twice
 * (`when`, `disabledWhen`) via the rules of hooks, which requires a component or custom hook
 * — see `renderChildren`, which mounts one `RenderNode` per sibling instead of calling a
 * plain function, so those hook calls land in a stable position across renders.
 *
 * Every case forwards only that kind's own option keys — never `{...node}` — so `when`,
 * `validate` and `colSpan` (and every other schema-only key) never leak into the kit's
 * props, and an option the node genuinely omits stays omitted rather than becoming an
 * explicit `undefined`, which React Aria and Radix reject under `exactOptionalPropertyTypes`.
 *
 * A block renders the component it names from `components`, with its `props` flat and every
 * `{ i18n }` value among them translated. Given `children`, it is a container: they render
 * through `renderChildren` — on a `Grid` when the block sets `columns` — and arrive as the
 * component's `children`. A container contributes nothing to a field's `name`.
 *
 * `node.when` false hides the node entirely (returns `null`, after both hooks have still
 * run); `node.disabledWhen` true only disables it — spec §5 draws that line deliberately, so
 * a disabled field's already-typed value stays visible and submitted rather than vanishing.
 * `disabledWhen` only reaches built-in and custom field kinds: a block has none, so it only
 * ever hides via `when`, never disables.
 *
 * Resolution order for a node past the built-in kinds (spec §4.7, §8): `components[component]`
 * for `type: 'block'` → `fields[node.type]` for a custom field kind → throw naming the type. A custom field goes through `form.AppField` directly,
 * the same TanStack primitive the built-in `create*Field` wrappers close over — see
 * `fieldRenderProps`, reused here so a custom field gets byte-for-byte the same binding shape
 * a built-in one does, not a hand-rolled subset of it. A block gets none of that: it has no
 * `name` and holds no value, so it renders from `props` alone.
 */
export function RenderNode<TValues>({ cell: Cell, ...args }: RenderNodeArgs<TValues>): ReactNode {
	// `form` carries far more than `FormFieldComponents` at runtime — the real bound instance
	// — so this narrows it to just the store shape `useConditionValue` needs, the same
	// `as unknown` pattern `buildFieldComponents` uses for `BindableForm`.
	const conditionForm = args.form as unknown as ConditionSubscribableForm<TValues>
	const visible = useConditionValue(conditionForm, args.node.when, true, args.context.itemPath)
	if (!visible) return null
	// Visibility is decided here, above the grid cell, so a hidden node takes no column; the
	// content below mounts only while the node shows.
	const content = <NodeContent {...args} />
	if (Cell === undefined) return content
	return <Cell colSpan={args.node.colSpan}>{content}</Cell>
}

/** The visible node, as the kit component for its kind — see {@link RenderNode}. */
function NodeContent<TValues>({ node, form, layout, context }: RenderNodeArgs<TValues>): ReactNode {
	const conditionForm = form as unknown as ConditionSubscribableForm<TValues>
	// A block carries no `disabledWhen`, `label` or `description` — what it shows is in `props`.
	const caption = isBlockNode(node) ? undefined : node
	const disabledByCondition = useConditionValue(conditionForm, caption?.disabledWhen, false, context.itemPath)
	// Unconditional, exactly like the two above: only the four select-like kinds can carry
	// `optionsFrom`, but every node has to have called this for the hook order to stay stable.
	// `undefined` for every node that does not.
	const optionsFrom = (node as OptionBearingNode).optionsFrom
	const sourceParams = useOptionSourceParams(conditionForm, optionsFrom)

	const label = resolveText(caption?.label, context.translate)
	const description = resolveText(caption?.description, context.translate)

	if (isCustomFieldNode(node)) {
		// `assertDocumentComponents` has already rejected an unregistered kind up front, before any
		// node rendered; this check only narrows the lookup.
		// Own keys only: a document string such as "toString" must not resolve an Object.prototype member.
		const CustomField =
			context.fields !== undefined && Object.hasOwn(context.fields, node.type) ? context.fields[node.type] : undefined
		if (CustomField === undefined) {
			throw new Error(missingCustomFieldMessage(node.type))
		}

		// A custom field has no `create*Field` wrapper (see `buildFieldComponents`), so it
		// binds through `form.AppField` directly — the same primitive every built-in wrapper
		// closes over. `form` carries far more than `FormFieldComponents` at runtime, exactly
		// as `conditionForm` above narrows the same instance the other way; see
		// `BindableForm`'s doc comment for why this stays a local cast rather than a wider
		// `RenderNodeArgs['form']` type.
		const bindableForm = form as unknown as BindableForm
		return (
			<bindableForm.AppField name={node.name}>
				{(field) => (
					<CustomField
						{...fieldRenderProps(field, node.type, {
							label,
							description,
							disabled: disabledByCondition,
							required: node.required,
							// A schema field's own `validate` is compiled into the *form*-level validator
							// by `buildValidator` (see `resolveSchemaValidators`), so it must not also be
							// attached per field here — that would run every constraint twice.
							validate: undefined,
						})}
						value={field.state.value}
						onChange={(value: unknown) => {
							field.handleChange(value as FieldValue)
						}}
						props={node.props ?? {}}
					/>
				)}
			</bindableForm.AppField>
		)
	}

	// The bound field set holds exactly what the form registered, so a built-in kind can be absent.
	// `assertDocumentComponents` has already rejected that up front; this only keeps the narrowing.
	if (isBuiltInFieldType(node.type)) {
		if ((form as Partial<BuiltInFieldComponents<TValues>>)[BUILT_IN_SLOT_BY_TYPE[node.type]] === undefined) {
			throw new Error(missingBuiltInFieldMessage(node.type))
		}
	}

	switch (node.type) {
		case FormFieldType.Text:
			return (
				<form.TextField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
				/>
			)
		case FormFieldType.Number:
			return (
				<form.NumberField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
				/>
			)
		case FormFieldType.Textarea:
			return (
				<form.TextareaField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
				/>
			)
		case FormFieldType.Select:
			return (
				<form.SelectField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...nodeOptionsProps(node, sourceParams, context.translate)}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
					{...(node.searchable !== undefined && { searchable: node.searchable })}
					{...(node.creatable !== undefined && { creatable: node.creatable })}
					{...(node.createLabel !== undefined && { createLabel: node.createLabel })}
				/>
			)
		case FormFieldType.Checkbox:
			return (
				<form.CheckboxField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
				/>
			)
		case FormFieldType.Switch:
			return (
				<form.SwitchField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
				/>
			)
		case FormFieldType.RadioGroup:
			return (
				<form.RadioGroupField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...nodeOptionsProps(node, sourceParams, context.translate)}
					{...(node.required !== undefined && { required: node.required })}
				/>
			)
		case FormFieldType.MultiSelect:
			return (
				<form.MultiSelectField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...nodeOptionsProps(node, sourceParams, context.translate)}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
					{...(node.searchable !== undefined && { searchable: node.searchable })}
					{...(node.creatable !== undefined && { creatable: node.creatable })}
					{...(node.createLabel !== undefined && { createLabel: node.createLabel })}
				/>
			)
		case FormFieldType.CheckboxGroup:
			return (
				<form.CheckboxGroupField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...nodeOptionsProps(node, sourceParams, context.translate)}
					{...(node.required !== undefined && { required: node.required })}
				/>
			)
		case FormFieldType.Date:
			return (
				<form.DateField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
				/>
			)
		case FormFieldType.DateRange:
			return (
				<form.DateRangeField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
				/>
			)
		case FormFieldType.Slider:
			return (
				<form.SliderField
					name={node.name}
					label={label}
					description={description}
					disabled={disabledByCondition}
					{...(node.required !== undefined && { required: node.required })}
					{...nodeKitProps(node)}
				/>
			)
		case ARRAY_NODE_TYPE: {
			// The node's own `name` is relative to whatever entry it sits in, so the absolute path
			// is rebuilt here the same way the runtime rebuilds it — this is what a nested array's
			// entries resolve against.
			const arrayPath = context.itemPath === undefined ? node.name : `${context.itemPath}.${node.name}`
			// The schema supplies the path and item defaults at runtime.
			const Array = form.Array as ErasedArray
			const ArrayButton = context.ArrayButton ?? NativeArrayButton
			const reorderable = node.reorderable
			const reorderLabels = typeof reorderable === 'object' ? reorderable : undefined
			const addLabel = resolveText(node.add?.label, context.translate) ?? 'Add'
			const removeLabel = resolveText(node.remove?.label, context.translate) ?? 'Remove'
			const moveUpLabel = resolveText(reorderLabels?.up?.label, context.translate) ?? 'Move up'
			const moveDownLabel = resolveText(reorderLabels?.down?.label, context.translate) ?? 'Move down'

			return (
				<Array
					name={node.name}
					disabled={disabledByCondition}
					newItem={defaultItemValue(node.children)}
					{...(node.validate?.maxLength !== undefined && {
						validate: { maxLength: node.validate.maxLength },
					})}
				>
					{({ items, field, add, canAdd, disabled, errors, invalid }) => (
						<fieldset
							data-slot='form-array'
							data-field={field.name}
							data-field-type='array'
							data-form-id={field.form.formId}
							data-invalid={invalid || undefined}
							disabled={disabled}
						>
							{label != null && <legend>{label}</legend>}
							{description != null && <p>{description}</p>}
							{items.map((item) => {
								const caption = itemLabelAt(node.item?.label, item.index, context.translate)
								return (
									<div
										key={item.key}
										data-slot='form-array-item'
										data-index={item.index}
									>
										{caption != null && <div data-slot='form-array-item-label'>{caption}</div>}
										{renderChildren(node.children, {
											form: { ...form, ...item },
											layout,
											context: { ...context, itemPath: `${arrayPath}[${String(item.index)}]` },
											columns: node.columns,
										})}
										<ArrayButton
											onClick={item.remove}
											disabled={disabled}
										>
											{removeLabel}
										</ArrayButton>
										{reorderable && (
											<>
												<ArrayButton
													onClick={item.moveUp}
													disabled={disabled || item.isFirst}
												>
													{moveUpLabel}
												</ArrayButton>
												<ArrayButton
													onClick={item.moveDown}
													disabled={disabled || item.isLast}
												>
													{moveDownLabel}
												</ArrayButton>
											</>
										)}
									</div>
								)
							})}
							{invalid && (
								<p
									data-slot='form-array-error'
									role='alert'
								>
									{errors.join(', ')}
								</p>
							)}
							<ArrayButton
								onClick={add}
								disabled={disabled || !canAdd}
							>
								{addLabel}
							</ArrayButton>
						</fieldset>
					)}
				</Array>
			)
		}
		case 'block': {
			// `assertDocumentComponents` has already rejected a missing component and `Grid` up front;
			// this lookup only narrows. Own keys only, exactly as for a custom field kind.
			const Block = Object.hasOwn(layout, node.component) ? layout[node.component] : undefined
			if (Block === undefined) throw new Error(missingBlockMessage(node.component))
			const props = resolveBlockProps(node.props, context.translate)
			if (node.children === undefined) return <Block {...props} />
			return <Block {...props}>{renderChildren(node.children, { form, layout, context, columns: node.columns })}</Block>
		}
		default: {
			// Every FormFieldType plus `block` and `array` is handled above, and
			// `isCustomFieldNode` has already pulled out anything else — this only fires for a
			// node type that grows a member without a matching case, which is exactly what
			// should throw.
			const unhandled: { type: string } = node
			throw new Error(`Unknown node type "${unhandled.type}".`)
		}
	}
}
