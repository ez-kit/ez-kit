import { serializePersistAddress } from '@ez-kit/store-core'

import { decodeRecord, validateSchema } from '../record'
import { readBlob } from '../storage/blob'

import type { Awaitable, PersistBinding } from './storage'
import type { PersistAddress } from '@ez-kit/store-core'

type LegacyField = {
	address: PersistAddress
	decode: (value: string, version: number) => unknown
}

export async function importLegacySnapshot<T extends object>({
	readLegacy,
	fields,
	target,
	validate,
	version = 0,
}: {
	readLegacy: () => Awaitable<unknown>
	fields: Readonly<Record<string, LegacyField>>
	target: PersistBinding<T>
	validate: (value: unknown) => T
	version?: number
}): Promise<'exists' | 'missing' | 'imported'> {
	validateSchema({ version })
	if ((await target.read()) !== null) return 'exists'
	const stored = await readLegacy()
	if (stored === null || stored === undefined) return 'missing'
	const values = readBlob(stored).keyed
	const migrated = Object.fromEntries(
		Object.entries(fields).flatMap(([key, { address, decode }]) => {
			const raw = values.get(serializePersistAddress(address))
			if (raw === undefined) return []
			const { value, version } = decodeRecord(raw)
			return [[key, decode(value, version)]]
		}),
	)
	if (!Object.keys(migrated).length) return 'missing'
	const state = validate(migrated)
	if ((await target.read()) !== null) return 'exists'
	await target.write({ state, version })
	return 'imported'
}
