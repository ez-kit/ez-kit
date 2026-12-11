import { createContext, useCallback, useContext, useRef } from 'react'

import { shownFieldErrors } from '../field-render-props'
import { scopeFieldProps } from '../field-scope'
import { fieldValidators } from '../field-validate'

import type { BindableForm, BoundFieldApi } from '../bindable-form'
import type { ArrayProps, ArrayScope, FormFieldComponents, FormPrimitives } from '../field-props'
import type { FieldValidateProps } from '../field-validate'
import type { ArrayKeys } from '@ez-kit/form-core'
import type { LensFieldComponent } from '@tanstack/react-form'
import type { ReactNode } from 'react'

/**
 * Changes whenever the entries' key order changes — the exact string is arbitrary, only its
 * identity as a *value* matters. `Scoped` reads this through `useContext` purely to subscribe:
 * React re-runs a context consumer even behind a `React.memo` bail-out, which a plain closure
 * read during render does not get. Without this, a memoized row wrapped around a scoped field
 * keeps stale props across a reorder and silently writes into the wrong entry — the field itself
 * still resolves its *current* path correctly (that part comes from `getPath`, read fresh every
 * call), but nothing forces the memoized parent to call it again.
 *
 * Each `ArrayBody` provides its own value, which **shadows** the outer one for everything nested
 * below it — so a nested array's provider only changes when *its own* key order changes, never
 * when an ancestor array's does. That is why the value is prefixed with the array's own
 * `fieldName`: a nested array's `fieldName` is itself the path the outer array resolved for that
 * entry (e.g. `teams[0].members`), so it changes whenever an ancestor reorders even though the
 * nested array's own `keys.keys` does not — which is exactly the case a memoized row one level
 * down needs to be forced to re-render for.
 */
const ArrayKeyOrderContext = createContext<string>('')

/**
 * Wraps one field component so its `name` prop — and, on `NativeField`, the validators'
 * `onChangeListenTo` / `onBlurListenTo` — is read as **item-relative** and handed on resolved
 * ({@link scopeFieldProps}).
 *
 * `getPath` is read during render rather than closed over as a plain string, so a single
 * `Scoped` instance stays valid across a reorder that renumbers its entry — the entry's own
 * key never changes, only the path the key currently resolves to. Subscribing to
 * `ArrayKeyOrderContext` is what makes that value actually get re-read when it changes; see the
 * context's own doc comment.
 *
 * Resolving here rather than inside `form.AppField` is what keeps the rest of the package
 * untouched: the wrapped component receives a fully absolute name, so its `AppField`, its
 * `fieldValidators` and the option-source plumbing's `setFieldValue` all address the right path
 * without knowing arrays exist.
 */
function scopeComponent<TProps extends { name: string }>(
	Inner: (props: TProps) => ReactNode,
	getPath: () => string | undefined,
): (props: TProps) => ReactNode {
	return function Scoped(props: TProps): ReactNode {
		useContext(ArrayKeyOrderContext)
		const prefix = getPath()
		return <Inner {...(prefix === undefined ? props : scopeFieldProps(props, prefix))} />
	}
}

/** Stable ids for the entries, maintained across add / remove / move. */
function useItemKeys(length: number): {
	keys: readonly string[]
	onAdd: () => void
	onInsert: (index: number) => void
	onRemove: (index: number) => void
	onMove: (from: number, to: number) => void
} {
	const nextId = useRef(0)
	const keysRef = useRef<string[]>([])
	const create = useCallback((): string => {
		const id = `item-${String(nextId.current)}`
		nextId.current += 1
		return id
	}, [])

	// The list can also change from outside — a reset, a server payload — and there is no event
	// for that, so the length is reconciled on render. Growth appends fresh ids; a shrink that
	// did not come through `onRemove` can only be truncated, since nothing says which went.
	while (keysRef.current.length < length) keysRef.current.push(create())
	if (keysRef.current.length > length) keysRef.current.length = length

	const onAdd = useCallback(() => {
		keysRef.current.push(create())
	}, [create])

	const onInsert = useCallback(
		(index: number) => {
			keysRef.current.splice(index, 0, create())
		},
		[create],
	)

	const onRemove = useCallback((index: number) => {
		keysRef.current.splice(index, 1)
	}, [])

	const onMove = useCallback((from: number, to: number) => {
		const [moved] = keysRef.current.splice(from, 1)
		if (moved !== undefined) keysRef.current.splice(to, 0, moved)
	}, [])

	return { keys: keysRef.current, onAdd, onInsert, onRemove, onMove }
}

/** Bind the headless array and scope its entry fields to their current paths. */
export function createArray<TFormData>(
	form: BindableForm,
	fieldComponents: FormFieldComponents<TFormData>,
	entryKeys: readonly string[],
): FormPrimitives<TFormData>['Array'] {
	const unscoped = fieldComponents as unknown as FormFieldComponents<unknown>

	return function ArrayPrimitive<TName extends ArrayKeys<TFormData>>({
		name,
		disabled,
		required,
		validate,
		newItem,
		children,
	}: ArrayProps<TFormData, TName>): ReactNode {
		return (
			<form.AppField
				name={name}
				validators={fieldValidators(name, validate)}
			>
				{(field) => (
					<ArrayBody
						field={field}
						fieldName={name}
						fieldComponents={unscoped}
						entryKeys={entryKeys}
						disabled={disabled}
						required={required}
						newItem={newItem}
						validate={validate}
						render={(scope) => (children as unknown as (s: typeof scope) => ReactNode)(scope)}
					/>
				)}
			</form.AppField>
		)
	} as FormPrimitives<TFormData>['Array']
}

/**
 * The members an entry scopes to its own path: the field components, the nested `Array`, the
 * headless `Field` and TanStack's `NativeField`.
 */
type EntryFields = FormFieldComponents<unknown> &
	Pick<FormPrimitives<unknown>, 'Array' | 'Field'> & { NativeField: LensFieldComponent<unknown, unknown> }

type ArrayBodyProps = {
	field: BoundFieldApi
	fieldName: string
	fieldComponents: FormFieldComponents<unknown>
	/** The members of `fieldComponents` scoped to each entry's path — see `scopedFieldsFor`. */
	entryKeys: readonly string[]
	disabled: boolean | undefined
	required: boolean | undefined
	newItem: unknown
	/** The list's constraints, including the `maxLength` used to compute `canAdd`. */
	validate: FieldValidateProps | undefined
	render: (scope: ArrayScope<unknown>) => ReactNode
}

function ArrayBody({
	field,
	fieldName,
	fieldComponents,
	entryKeys,
	disabled,
	required,
	newItem,
	validate,
	render,
}: ArrayBodyProps): ReactNode {
	const list = Array.isArray(field.state.value) ? (field.state.value as readonly unknown[]) : []
	const keys = useItemKeys(list.length)

	const pathsRef = useRef(new Map<string, string>())
	const scopedFieldsRef = useRef(new Map<string, EntryFields>())

	const write = (next: readonly unknown[]): void => {
		field.handleChange(next)
	}

	const add = (): void => {
		keys.onAdd()
		write([...list, newItem])
	}

	const insert = (index: number, value?: unknown): void => {
		keys.onInsert(index)
		const next = [...list]
		next.splice(index, 0, value === undefined ? newItem : value)
		write(next)
	}

	const remove = (index: number): void => {
		keys.onRemove(index)
		write(list.filter((_, position) => position !== index))
	}

	const move = (from: number, to: number): void => {
		keys.onMove(from, to)
		const next = [...list]
		const [moved] = next.splice(from, 1)
		if (moved !== undefined) next.splice(to, 0, moved)
		write(next)
	}

	/**
	 * The item's own field set (`item.TextField`, …), scoped to this entry's path — cached by
	 * **key** so each component keeps its identity across reorders.
	 *
	 * Only `entryKeys` are copied in — the field components, nested arrays included. `Submit` has
	 * no `name` to prefix, and scoping it would only hand it a bogus one; it is reached through the
	 * form, not the entry, as the registered components are.
	 */
	const scopedFieldsFor = (key: string): EntryFields => {
		const existing = scopedFieldsRef.current.get(key)
		if (existing !== undefined) return existing

		const unscopedRecord = fieldComponents as unknown as Record<string, (props: { name: string }) => ReactNode>
		const record = Object.fromEntries(
			entryKeys.map((name) => [
				name,
				scopeComponent(unscopedRecord[name] as (props: { name: string }) => ReactNode, () => pathsRef.current.get(key)),
			]),
		) as unknown as EntryFields
		scopedFieldsRef.current.set(key, record)
		return record
	}

	const items = list.map((_, index) => {
		const key = keys.keys[index] ?? String(index)
		pathsRef.current.set(key, `${fieldName}[${String(index)}]`)
		return {
			...scopedFieldsFor(key),
			key,
			index,
			isFirst: index === 0,
			isLast: index === list.length - 1,
			remove: () => {
				remove(index)
			},
			moveUp: () => {
				if (index > 0) move(index, index - 1)
			},
			moveDown: () => {
				if (index < list.length - 1) move(index, index + 1)
			},
		}
	})

	// Release cached components when their entries leave the list.
	const liveKeys = new Set(keys.keys)
	for (const key of pathsRef.current.keys()) {
		if (liveKeys.has(key)) continue
		pathsRef.current.delete(key)
		scopedFieldsRef.current.delete(key)
	}

	const errors = shownFieldErrors(field)
	const invalid = errors.length > 0
	const { maxLength } = validate ?? {}
	const canAdd = maxLength === undefined || list.length < maxLength

	return (
		<ArrayKeyOrderContext.Provider value={`${fieldName}:${keys.keys.join(',')}`}>
			{render({
				items,
				add,
				insert,
				remove,
				move,
				canAdd,
				errors,
				invalid,
				// The scope hands out facts, never the tri-state `disabled` / `required` allow as
				// props — see the doc comment on `ArrayScope`.
				disabled: disabled ?? false,
				required: required ?? false,
				field,
			})}
		</ArrayKeyOrderContext.Provider>
	)
}
