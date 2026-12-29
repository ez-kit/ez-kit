import { PACKAGE_TAG } from '../package-tag'

import { paramArray } from './param-array'
import { paramBigInt } from './param-bigint'
import { paramBoolean } from './param-boolean'
import { paramDate } from './param-date'
import { isJsonRecord, paramJson } from './param-json'
import { paramNumber } from './param-number'
import { paramString } from './param-string'

import type { AnyCodec, Codec } from './codec'

/** Human-readable brands for runtime values that have no `typeof` of their own. */
enum ValueBrand {
	Null = 'null',
	Array = 'array',
	Object = 'object',
}

/** Maps a primitive `typeof` tag to the parser factory that handles it. */
const PRIMITIVE_PARSERS: Partial<Record<string, () => AnyCodec>> = {
	string: paramString,
	number: paramNumber,
	boolean: paramBoolean,
	bigint: paramBigInt,
}

function describe(value: unknown): string {
	if (value === null) {
		return ValueBrand.Null
	}
	if (Array.isArray(value)) {
		return ValueBrand.Array
	}
	if (typeof value === 'object') {
		const named = value as { constructor?: { name?: string } }
		return named.constructor?.name ?? ValueBrand.Object
	}
	return typeof value
}

function unresolvable(pathLabel: string, value: unknown): never {
	throw new Error(
		`${PACKAGE_TAG} cannot auto-resolve a parser for "${pathLabel}" (value: ${describe(value)}). ` +
			`Choose supported fields with partialize or use a custom storage adapter.`,
	)
}

// A non-empty default needs an explicit query value to represent an empty array.
function autoArray<T>(parser: Codec<T[]>) {
	return {
		...parser,
		stringify(value: T[]) {
			return value.length === 0 ? '' : parser.stringify(value)
		},
	}
}

/** Infer a stable query format from each field's initial value. */
export function resolveParser(value: unknown, pathLabel: string): AnyCodec {
	const primitive = PRIMITIVE_PARSERS[typeof value]
	if (primitive) {
		return primitive()
	}
	if (value instanceof Date) {
		return paramDate()
	}
	if (Array.isArray(value)) {
		const first: unknown = value[0]
		if (value.length === 0 || (typeof first === 'object' && !(first instanceof Date)))
			return paramJson(value, pathLabel)
		const homogeneous = value.every((item: unknown) =>
			first instanceof Date ? item instanceof Date : typeof item === typeof first,
		)
		if (!homogeneous) return paramJson(value, pathLabel)
		return autoArray(paramArray(resolveParser(first, pathLabel)))
	}
	if (isJsonRecord(value)) return paramJson(value, pathLabel)
	return unresolvable(pathLabel, value)
}
