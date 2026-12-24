import {
	ACTIONS_COLUMN_ID,
	ColumnFormMode,
	CommitStatus,
	resolveColumnFormConfig,
	SELECTION_COLUMN_ID,
} from '@ez-kit/data-grid-core'

import { useCellTypes } from '../cell-types-context'
import { useGridComponents } from '../components-context'
import { ItemsSourceSlot, useItemsListsFor } from '../items-source'
import { ActionsCellState } from '../types'
import { getCommonPinStyles } from '../utils/pin-styles'
import { shallow } from '../utils/shallow-equal'
import { getVisualLeafColumns } from '../utils/visual-column-order'

import { formatBatchValue } from './batch-preview'
import { columnTrackAttrs, useColumnWindow } from './column-window-context'
import { flexRender } from './flex-render'
import { inlineInputText } from './inline-input-text'
import { fieldItemsProps } from './items-view'
import { useDataGridState, useDataGridTable } from './table-context'
import { useGridEventListener } from './use-grid-event-listener'
import { useRowSectionRef } from './virtual-context'
import { columnNameOf, VisuallyHiddenLabel } from './visually-hidden'

import type { CellTypeRegistry } from '../cell-types-context'
import type { ListRead } from '../items-source'
import type { InputProps } from '../types'
import type { FormColumnMeta, FieldState } from '@ez-kit/data-grid-core'
import type { ChangeEvent, ComponentType, ReactNode } from 'react'

/** Marks the draft row, so a keydown anywhere inside it can be told from one outside. */
const CREATING_ROW_ATTR = 'data-creating-row'

/**
 * Inline creating row rendered inside <tbody>.
 * Renders an input cell for each non-system column.
 * Used for creating.mode = 'row' | 'pin-row'.
 * Edit-mode renderers receive a {@link FieldState} with `error` / `errors` / `onBlur`.
 */
export function CreatingRow() {
	const flowRef = useRowSectionRef<HTMLTableRowElement>('creating')
	const table = useDataGridTable()
	const state = useDataGridState((s) => s.creating)
	// A creation row renders both the visual column order and each pinned field's offset.
	const window = useColumnWindow()
	const columnModels = useCreatingColumns()
	const gridComponents = useGridComponents()
	const { Tr, Td, Input, Checkbox } = gridComponents.core
	const { ActionsCell } = gridComponents.rowActions
	const cellTypes = useCellTypes()
	const values = state.values
	const errors = state.errors
	const isValidating = state.commitStatus === CommitStatus.Validating
	const isPending = state.commitStatus !== CommitStatus.Idle
	const creatingConfig = table.options.creating
	const isPinRow = creatingConfig?.mode === 'pin-row'
	const canCancel = !isPinRow || state.tempId !== undefined
	const columns = columnModels.map(({ column }) => column)
	// Every field's list, read in one hook: the row renders its fields in a loop, which cannot call
	// one per field.
	const lists = useItemsListsFor(columns.map(creatingListRead))

	// Enter commits the draft, Escape abandons it — the same pair a cell edit answers to
	// (`cell.tsx`), and the only way to finish the row when its save / cancel buttons live in the
	// toolbar rather than in an actions cell. A pinned draft row is never cancelled: it has no
	// closed state to return to.
	useGridEventListener('keydown', (event) => {
		// Already handled by something nearer the user — a select popover closing on Escape.
		if (event.defaultPrevented || event.isComposing) return
		if (!(event.target instanceof Element) || event.target.closest(`[${CREATING_ROW_ATTR}]`) === null) return
		if (event.key === 'Enter') {
			event.preventDefault()
			void table.creating.commit()
		} else if (event.key === 'Escape' && canCancel) {
			event.preventDefault()
			table.creating.cancel()
		}
	})

	return (
		<Tr
			ref={flowRef}
			data-slot='tr'
			{...{ [CREATING_ROW_ATTR]: '' }}
		>
			{columnModels.map(({ column: col, pinned, pinVars }, index) => {
				// `ColumnMeta` is declared `in out` in both its `TFeatures` and its `TData` upstream, so no
				// concrete instantiation is assignable to any other and this cast is forced by the variance
				// annotation rather than chosen. `FormColumnMeta` is the one name core declares for it, and
				// this is the same cast core's own `creating.ts` makes at its boundary.
				const meta = col.columnDef.meta as FormColumnMeta | undefined
				const trackIndex = window?.byId.get(col.id)?.index
				const { style: trackStyle, ...trackAttrs } = trackIndex === undefined ? {} : columnTrackAttrs(trackIndex)
				const cellAttrs = {
					'data-column-id': col.id,
					...(pinned ? { 'data-pinned': pinned } : {}),
					...trackAttrs,
					style: { ...pinVars, ...trackStyle },
					pinned,
				}

				if (meta?.isSystemColumn) {
					if (col.id === ACTIONS_COLUMN_ID) {
						return (
							<Td
								key={col.id}
								data-slot='td'
								{...cellAttrs}
							>
								<ActionsCell
									state={ActionsCellState.Creating}
									onSave={async () => {
										await table.creating.commit()
									}}
									onCancel={() => {
										table.creating.cancel()
									}}
									canCancel={canCancel}
									isPending={isPending}
								/>
							</Td>
						)
					}
					if (col.id === SELECTION_COLUMN_ID) {
						return (
							<Td
								key={col.id}
								data-slot='td'
								{...cellAttrs}
							>
								<Checkbox
									value={false}
									disabled
									aria-label={table.grid.messages.selection.selectRow}
								/>
							</Td>
						)
					}
					return (
						<Td
							key={col.id}
							data-slot='td'
							{...cellAttrs}
						/>
					)
				}

				if (meta?.creating === false) {
					return (
						<Td
							key={col.id}
							data-slot='td'
							{...cellAttrs}
						/>
					)
				}

				const raw = values[col.id]
				const value = raw ?? ''
				const onChange = (v: unknown): void => {
					table.creating.setValue(col.id, v)
				}
				const onBlur = (): void => {
					void table.creating.validateField(col.id)
				}
				const fieldErrors = errors[col.id] ?? []
				const fieldError = fieldErrors[0]
				const fieldLists = lists[index]
				const fieldState: FieldState = {
					id: `creating-${col.id}`,
					value,
					inputText: inlineInputText(table, state.initialValues, col.id, raw),
					onChange,
					onBlur,
					...fieldItemsProps(meta ?? {}, ItemsSourceSlot.Creating, fieldLists?.options, fieldLists?.labels, value),
					error: fieldError,
					errors: fieldErrors,
					isValidating,
				}

				return (
					<Td
						key={col.id}
						data-slot='td'
						{...cellAttrs}
						data-grid-editor=''
						{...(fieldError ? { 'data-error': true } : {})}
					>
						{renderCreatingInput({
							meta,
							field: fieldState,
							cellTypes,
							Input,
							// The column's header is the label a sighted user reads above this cell. It is
							// the placeholder, and — through the hidden label / `aria-label` below — the
							// accessible name too, so the two can never say different things.
							name: columnNameOf(col.columnDef.header, col.id),
						})}
					</Td>
				)
			})}
		</Tr>
	)
}

// ── helpers ───────────────────────────────────────────────────────────────

/**
 * The list read of one column of the draft row. A system column or one with `creating: false`
 * renders no field, so it reads nothing — its meta is left out rather than its read, which keeps
 * the reads positional with the columns.
 */
function creatingListRead(col: { id: string; columnDef: { meta?: unknown } }): ListRead {
	const meta = col.columnDef.meta as FormColumnMeta | undefined
	const hasField = meta !== undefined && meta.isSystemColumn !== true && meta.creating !== false
	return { id: col.id, meta: hasField ? meta : {}, slot: ItemsSourceSlot.Creating }
}

type CreatingInputArgs = {
	meta: FormColumnMeta | undefined
	field: FieldState
	cellTypes: CellTypeRegistry
	Input: ComponentType<InputProps>
	/** The column's header text: this control's placeholder and its accessible name. */
	name: string
}

function renderCreatingInput({ meta, field, cellTypes, Input, name }: CreatingInputArgs): ReactNode {
	/**
	 * The draft row renders no visible label — `FieldState.label` is set only in the modal form,
	 * where a kit composite draws one. Inline, the header cell above is the label, and a screen
	 * reader cannot follow that: axe reported `label` on every field of the creating row, in both
	 * kits. See {@link VisuallyHiddenLabel}.
	 */
	const label = <VisuallyHiddenLabel htmlFor={field.id}>{name}</VisuallyHiddenLabel>
	// 1. column-level creating.component, falling back to editing.component
	const creatingConfig = resolveColumnFormConfig(meta, ColumnFormMode.Creating)
	if (creatingConfig !== false && creatingConfig !== undefined) {
		const comp = creatingConfig.component
		if (comp)
			return (
				<>
					{label}
					{flexRender(comp, field)}
				</>
			)
	}

	// 2. registry creating → editing fallback by cell type
	const cellTypeId = meta?.cell?.type
	if (cellTypeId) {
		const def = cellTypes[cellTypeId]
		const comp = def?.creating ?? def?.editing
		if (comp)
			return (
				<>
					{label}
					{flexRender(comp, field)}
				</>
			)
	}

	// 3. default Input
	return (
		<Input
			value={field.value as string | number | readonly string[]}
			placeholder={name}
			aria-label={name}
			onChange={(e: ChangeEvent<HTMLInputElement>) => {
				field.onChange(e.target.value)
			}}
			onBlur={field.onBlur}
		/>
	)
}

function useCreatingColumns() {
	const table = useDataGridTable()
	const window = useColumnWindow()
	const normalColumns = useDataGridState(
		() =>
			table.grid.virtualization?.column
				? null
				: getVisualLeafColumns(table).map((column) => ({
						column,
						pinned: column.getIsPinned(),
						pinVars: getCommonPinStyles(column),
					})),
		{
			compare: (a, b) => {
				if (!a || !b) return a === b
				return (
					a.length === b.length &&
					a.every((entry, index) => {
						const other = b[index]
						return (
							entry.column === other?.column && entry.pinned === other.pinned && shallow(entry.pinVars, other.pinVars)
						)
					})
				)
			},
		},
	)
	return (
		window?.tracks.map(({ column, pin }) => ({
			column,
			pinned: pin,
			pinVars: getCommonPinStyles(column),
		})) ??
		normalColumns ??
		[]
	)
}
/** Previews have no TanStack Row. Only read direct fields on the partial draft. */
export function BatchCreatedRows() {
	const created = useDataGridState((s) => s.batch.created)
	return Object.values(created).map(({ tempId, values }) => (
		<BatchCreatedRow
			key={tempId}
			tempId={tempId}
			values={values}
		/>
	))
}
function BatchCreatedRow({ tempId, values }: { tempId: string; values: object }) {
	const ref = useRowSectionRef<HTMLTableRowElement>(`draft-${tempId}`)
	const window = useColumnWindow()
	const table = useDataGridTable<object>()
	const models = useCreatingColumns()
	const { Tr, Td, Button } = useGridComponents().core

	const messages = table.grid.messages.batch
	useDataGridState((s) => s.creating)
	const actions = models.find(({ column }) => column.id === ACTIONS_COLUMN_ID) ?? models.at(-1)
	useDataGridState((s) => s.batch.isApplying)

	const { canEditCreated, canRemoveCreated } = table._batch
	return (
		<Tr
			key={tempId}
			ref={ref}
			data-slot='tr'
			data-batch='created'
		>
			{models.map((model) => {
				const { column, pinned, pinVars } = model
				const trackIndex = window?.byId.get(column.id)?.index
				const { style, ...attrs } = trackIndex === undefined ? {} : columnTrackAttrs(trackIndex)
				const def = column.columnDef
				const key = 'accessorKey' in def ? def.accessorKey : undefined
				const value =
					typeof key === 'string' && Object.hasOwn(values, key) ? (values as Record<string, unknown>)[key] : undefined
				const cellStyle = { ...pinVars, ...style }
				return (
					<Td
						key={column.id}
						data-slot='td'
						{...attrs}
						style={cellStyle}
						pinned={pinned}
						{...(pinned ? { 'data-pinned': pinned } : {})}
					>
						{!def.meta?.isSystemColumn &&
							formatBatchValue(value, column, ItemsSourceSlot.Creating, table.grid.messages)}
						{model === actions && (
							<>
								<Button
									type='button'
									data-slot='batch-edit-created'
									disabled={!canEditCreated(tempId)}
									onClick={() => {
										table.batch.editCreated(tempId)
									}}
								>
									{messages.editCreated}
								</Button>
								<Button
									type='button'
									data-slot='batch-remove-created'
									disabled={!canRemoveCreated(tempId)}
									onClick={() => {
										table.batch.resetRow(tempId)
									}}
								>
									{messages.removeCreated}
								</Button>
							</>
						)}
					</Td>
				)
			})}
		</Tr>
	)
}
