import { resolveColumnFormConfig } from '../column/resolve-form-config'

import { ValidationError } from './validation'

import type { ColumnFormMode, FormColumnMeta } from '../column/resolve-form-config'

/** The column metadata needed to map a generated form field to a domain field. */
export type FormFieldColumn = {
	id: string
	columnDef: {
		accessorKey?: string | undefined
		meta?:
			| {
					isSystemColumn?: boolean | undefined
					creating?: unknown
					editing?: unknown
			  }
			| undefined
	}
}

/** A captured mapping from column ids used by form state to fields on the domain row. */
export type FormFieldMapping = {
	fields: ReadonlyMap<string, string>
	writable: ReadonlyMap<string, string>
}

/** Capture leaf-column mappings when a form opens. */
export function captureWritableFieldMapping(
	columns: readonly FormFieldColumn[],
	mode: ColumnFormMode,
): FormFieldMapping {
	const fields = new Map<string, string>()
	const writable = new Map<string, string>()
	for (const column of columns) {
		const field = column.columnDef.accessorKey
		if (!field || column.columnDef.meta?.isSystemColumn) continue
		fields.set(column.id, field)
		if (resolveColumnFormConfig(column.columnDef.meta as FormColumnMeta | undefined, mode) !== false)
			writable.set(column.id, field)
	}
	return { fields, writable }
}

/** Reject a save when an open form's writable fields no longer match current leaf columns. */
export function assertFieldMappingCurrent(
	captured: FormFieldMapping,
	current: FormFieldMapping,
	mode: ColumnFormMode,
): void {
	if (sameMapping(captured.writable, current.writable)) return
	throw new ValidationError({
		formError: `The ${mode} fields changed while the form was open. Reopen the form before saving.`,
	})
}

function sameMapping(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
	return a.size === b.size && [...a].every(([id, field]) => b.get(id) === field)
}

/** Map domain defaults into form keys, preserving fields that have no corresponding column. */
export function mapDomainValuesToForm(
	values: Record<string, unknown>,
	{ fields, writable }: FormFieldMapping,
): { values: Record<string, unknown>; passthrough: Record<string, unknown> } {
	const byField = new Map([...fields].map(([columnId, field]) => [field, columnId]))
	for (const [id, field] of writable) byField.set(field, id)
	const mapped: Record<string, unknown> = {}
	const passthrough: Record<string, unknown> = {}
	for (const [field, value] of Object.entries(values)) {
		const columnId = byField.get(field)
		if (columnId === undefined) passthrough[field] = value
		else mapped[columnId] = value
	}
	return { values: mapped, passthrough }
}

/** Map form values into row fields and retain domain defaults with no form column. */
export function mapFormValuesToDomain(
	values: Record<string, unknown>,
	{ fields, writable }: FormFieldMapping,
	passthrough: Record<string, unknown> = {},
): Record<string, unknown> {
	const result: Record<string, unknown> = {}
	const editable = new Set(writable.values())
	for (const [columnId, value] of Object.entries(values)) {
		const field = fields.get(columnId)
		if (field === undefined) result[columnId] = value
		else if (writable.has(columnId) || !editable.has(field)) result[field] = value
	}
	return { ...result, ...passthrough }
}
