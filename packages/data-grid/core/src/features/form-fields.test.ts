import { describe, expect, it } from 'vitest'

import { ColumnFormMode } from '../column/resolve-form-config'

import {
	assertFieldMappingCurrent,
	captureWritableFieldMapping,
	mapDomainValuesToForm,
	mapFormValuesToDomain,
} from './form-fields'

describe('form field mappings for batch writes', () => {
	it('maps aliases, leaves hidden defaults intact, and keeps unknown domain defaults', () => {
		const mapping = captureWritableFieldMapping(
			[
				{ id: 'publicName', columnDef: { accessorKey: 'name', meta: {} } },
				{ id: 'tenant', columnDef: { accessorKey: 'tenantId', meta: { creating: false } } },
			],
			ColumnFormMode.Creating,
		)
		const seeded = mapDomainValuesToForm({ name: 'Ada', tenantId: 't1', hidden: true }, mapping)

		expect(seeded.values).toEqual({ publicName: 'Ada', tenant: 't1' })
		expect(seeded.passthrough).toEqual({ hidden: true })
		expect(mapFormValuesToDomain({ ...seeded.values, publicName: 'Grace' }, mapping, seeded.passthrough)).toEqual({
			name: 'Grace',
			tenantId: 't1',
			hidden: true,
		})
		expect(mapping.writable).toEqual(new Map([['publicName', 'name']]))
	})

	it('rejects a changed writable alias mapping at save time', () => {
		const captured = captureWritableFieldMapping(
			[{ id: 'label', columnDef: { accessorKey: 'name', meta: {} } }],
			ColumnFormMode.Editing,
		)
		const current = captureWritableFieldMapping(
			[{ id: 'label', columnDef: { accessorKey: 'displayName', meta: {} } }],
			ColumnFormMode.Editing,
		)

		expect(() => {
			assertFieldMappingCurrent(captured, current, ColumnFormMode.Editing)
		}).toThrow(/fields changed/)
	})

	it('accepts unchanged leaf mappings and ignores non-writable fields in the write contract', () => {
		const columns = [
			{ id: 'name', columnDef: { accessorKey: 'name', meta: {} } },
			{ id: 'computed', columnDef: { accessorKey: 'computed', meta: { editing: false } } },
		]
		const captured = captureWritableFieldMapping(columns, ColumnFormMode.Editing)
		const current = captureWritableFieldMapping(columns, ColumnFormMode.Editing)

		expect(() => {
			assertFieldMappingCurrent(captured, current, ColumnFormMode.Editing)
		}).not.toThrow()
		expect([...captured.writable]).toEqual([['name', 'name']])
	})
})
