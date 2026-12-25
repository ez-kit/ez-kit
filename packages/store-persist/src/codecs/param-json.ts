import { PACKAGE_TAG } from '../package-tag'

import type { AnyCodec } from './codec'

type JsonRoot = 'array' | 'object'

function error(pathLabel: string, reason: string): Error {
	return new Error(`${PACKAGE_TAG} JSON codec for "${pathLabel}": ${reason}`)
}

function isPlainObject(value: object): boolean {
	const prototype = Object.getPrototypeOf(value) as object | null
	return prototype === Object.prototype || prototype === null
}

function validateJsonValue(value: unknown, pathLabel: string, path: string, ancestors: WeakSet<object>): void {
	if (value === null || typeof value === 'string' || typeof value === 'boolean') return
	if (typeof value === 'number') {
		if (Number.isFinite(value)) return
		throw error(pathLabel, `non-finite number at ${path} is not valid JSON`)
	}
	if (typeof value !== 'object') throw error(pathLabel, `value at ${path} (${typeof value}) is not valid JSON`)

	if (ancestors.has(value)) throw error(pathLabel, `circular reference at ${path}`)
	ancestors.add(value)
	try {
		if (Array.isArray(value)) {
			if (Object.getPrototypeOf(value) !== Array.prototype)
				throw error(pathLabel, `array at ${path} has a non-standard prototype`)
			for (const key of Reflect.ownKeys(value)) {
				if (key === 'length') continue
				if (typeof key !== 'string' || !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length)
					throw error(pathLabel, `extra property at ${path} is not valid JSON`)
			}
			for (let index = 0; index < value.length; index += 1) {
				const descriptor = Object.getOwnPropertyDescriptor(value, String(index))
				if (!descriptor || !('value' in descriptor))
					throw error(pathLabel, `array item ${String(index)} at ${path} is missing or is an accessor`)
				validateJsonValue(descriptor.value as unknown, pathLabel, `${path}[${String(index)}]`, ancestors)
			}
			return
		}

		if (!isPlainObject(value)) throw error(pathLabel, `object at ${path} is not a plain JSON object`)
		for (const key of Reflect.ownKeys(value)) {
			if (typeof key !== 'string') throw error(pathLabel, `symbol property at ${path} is not valid JSON`)
			const descriptor = Object.getOwnPropertyDescriptor(value, key)
			if (!descriptor?.enumerable || !('value' in descriptor))
				throw error(pathLabel, `property ${JSON.stringify(key)} at ${path} is not a plain JSON value`)
			validateJsonValue(descriptor.value as unknown, pathLabel, `${path}.${key}`, ancestors)
		}
	} finally {
		ancestors.delete(value)
	}
}

// Validate defaults as well as writes so unsupported data never silently disappears.
export function paramJson(initial: object, pathLabel: string): AnyCodec {
	const root: JsonRoot = Array.isArray(initial) ? 'array' : 'object'
	function check(value: unknown) {
		if (root === 'array' ? !Array.isArray(value) : !isJsonRecord(value))
			throw error(pathLabel, `expected a JSON ${root} root`)
		validateJsonValue(value, pathLabel, '$', new WeakSet())
	}
	check(initial)
	return {
		stringify(value) {
			check(value)
			return JSON.stringify(value)
		},
		parse(raw) {
			const value: unknown = JSON.parse(raw)
			check(value)
			return value
		},
	}
}

export function isJsonRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value) && isPlainObject(value)
}
