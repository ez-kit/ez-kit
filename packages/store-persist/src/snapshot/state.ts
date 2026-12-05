import type { PathWrite, StorePort } from '@ez-kit/store-core'

export const systemWrites = new WeakMap<object, readonly PathWrite[]>()

export function cloneDefault(value: unknown, seen = new WeakMap<object, object>()): unknown {
	if (value === null || typeof value !== 'object') return value
	const previous = seen.get(value)
	if (previous) return previous
	const prototype = Object.getPrototypeOf(value) as object | null
	const copy: object =
		value instanceof Date ? new Date(value.getTime()) : Array.isArray(value) ? [] : (Object.create(prototype) as object)
	Object.setPrototypeOf(copy, prototype)
	seen.set(value, copy)
	for (const key of Reflect.ownKeys(value)) {
		const descriptor = Object.getOwnPropertyDescriptor(value, key)
		if (!descriptor) continue
		if ('value' in descriptor) descriptor.value = cloneDefault(descriptor.value, seen)
		Object.defineProperty(copy, key, descriptor)
	}
	return copy
}

const unsafeKeys = new Set(['__proto__', 'prototype', 'constructor'])

export function dataEntries(value: object): [string, unknown][] {
	return Object.entries(value).filter(([key, member]) => !unsafeKeys.has(key) && typeof member !== 'function')
}

export function copyState(value: object): Record<string, unknown> {
	return Object.fromEntries(dataEntries(value).map(([key, member]) => [key, cloneDefault(member)]))
}

export function equalValue(left: unknown, right: unknown, seen = new WeakMap<object, object>()): boolean {
	if (Object.is(left, right)) return true
	if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false
	if (Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)) return false
	if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime()
	if (Array.isArray(left) && Array.isArray(right) && left.length !== right.length) return false
	if (seen.get(left) === right) return true
	seen.set(left, right)
	const entries = dataEntries(left)
	return (
		entries.length === dataEntries(right).length &&
		entries.every(([key, value]) => Object.hasOwn(right, key) && equalValue(value, Reflect.get(right, key), seen))
	)
}

export function applySnapshot<T extends object>(store: T, port: StorePort<T>, writes: readonly PathWrite[]): void {
	const previous = systemWrites.get(store)
	systemWrites.set(store, previous ? [...previous, ...writes] : writes)
	try {
		port.write(store, writes)
	} finally {
		if (previous) systemWrites.set(store, previous)
		else systemWrites.delete(store)
	}
}
