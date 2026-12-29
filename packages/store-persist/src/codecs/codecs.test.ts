import { describe, expect, it } from 'vitest'

import { resolveParser } from './auto'

import { paramArray, paramBigInt, paramBoolean, paramDate, paramNumber, paramString } from './index'

import type { AnyCodec } from './codec'

describe('@ez-kit/store-persist param parsers', () => {
	describe('paramString', () => {
		it('round-trips strings', () => {
			const parser = paramString()
			expect(parser.stringify('shoes')).toBe('shoes')
			expect(parser.parse('shoes')).toBe('shoes')
		})
	})

	describe('paramNumber', () => {
		it('round-trips finite numbers', () => {
			const parser = paramNumber()
			expect(parser.stringify(5)).toBe('5')
			expect(parser.parse('5')).toBe(5)
		})

		it.each(['Infinity', '-Infinity', '+Infinity', '1e999', '-1e999', 'NaN'])(
			'rejects non-finite input %s before it can enter state',
			(raw) => {
				expect(() => paramNumber().parse(raw)).toThrow()
			},
		)

		it('retains finite boundary values', () => {
			const codec = paramNumber()
			for (const value of [0, Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE, -Number.MIN_VALUE]) {
				expect(codec.parse(codec.stringify(value) ?? '')).toBe(value)
			}
		})

		it('omits non-finite numbers', () => {
			const parser = paramNumber()
			expect(parser.stringify(Number.NaN)).toBeNull()
			expect(parser.stringify(Number.POSITIVE_INFINITY)).toBeNull()
		})

		it('throws on invalid input so the engine can fall back', () => {
			const parser = paramNumber()
			expect(() => parser.parse('abc')).toThrow()
			expect(() => parser.parse('')).toThrow()
		})
	})

	describe('paramBoolean', () => {
		it('round-trips booleans and reads 1/0', () => {
			const parser = paramBoolean()
			expect(parser.stringify(true)).toBe('true')
			expect(parser.parse('true')).toBe(true)
			expect(parser.parse('false')).toBe(false)
			expect(parser.parse('1')).toBe(true)
			expect(parser.parse('0')).toBe(false)
		})

		it('throws on invalid input', () => {
			expect(() => paramBoolean().parse('yes')).toThrow()
		})
	})

	describe('paramArray', () => {
		it('round-trips arrays and omits empty', () => {
			const parser = paramArray(paramString())
			expect(parser.stringify(['a', 'b'])).toBe('a,b')
			expect(parser.parse('a,b')).toEqual(['a', 'b'])
			expect(parser.stringify([])).toBeNull()
			expect(parser.parse('')).toEqual([])
		})

		it('protects the separator inside item values', () => {
			const parser = paramArray(paramString())
			const encoded = parser.stringify(['a,b', 'c'])
			expect(encoded).not.toBeNull()
			expect(parser.parse(encoded ?? '')).toEqual(['a,b', 'c'])
		})

		it('round-trips numbers via a nested parser', () => {
			const parser = paramArray(paramNumber())
			expect(parser.parse('1,2,3')).toEqual([1, 2, 3])
		})
	})

	describe('paramDate', () => {
		it('round-trips a Date via ISO', () => {
			const parser = paramDate()
			const date = new Date('2026-06-10T00:00:00.000Z')
			expect(parser.stringify(date)).toBe('2026-06-10T00:00:00.000Z')
			expect(parser.parse('2026-06-10T00:00:00.000Z').getTime()).toBe(date.getTime())
		})

		it('throws on an invalid date string', () => {
			expect(() => paramDate().parse('not-a-date')).toThrow()
		})
	})

	describe('paramBigInt', () => {
		it('round-trips bigints', () => {
			const parser = paramBigInt()
			expect(parser.stringify(42n)).toBe('42')
			expect(parser.parse('42')).toBe(42n)
		})

		it('throws on invalid input', () => {
			expect(() => paramBigInt().parse('x')).toThrow()
		})
	})

	describe('resolveParser (auto)', () => {
		it('resolves built-in brands from runtime values', () => {
			expect(resolveParser('a', 'f').stringify('a')).toBe('a')
			expect(resolveParser(1, 'f').stringify(2)).toBe('2')
			expect(resolveParser(true, 'f').stringify(false)).toBe('false')
			expect(resolveParser(1n, 'f').stringify(3n)).toBe('3')
			expect(
				resolveParser(new Date('2026-01-01T00:00:00.000Z'), 'f').stringify(new Date('2026-01-01T00:00:00.000Z')),
			).toBe('2026-01-01T00:00:00.000Z')
			expect(resolveParser(['a', 'b'], 'f').stringify(['a', 'b'])).toBe('a,b')
		})

		it('throws naming the field for unresolvable values', () => {
			expect(() => resolveParser(null, 'data')).toThrow(/data/)
			expect(() => resolveParser(new Set(), 'data')).toThrow(/data/)
		})

		it('resolves an empty array as JSON', () => {
			const parser = resolveParser([], 'tags')
			expect(parser.stringify([])).toBe('[]')
			expect(parser.parse('[]')).toEqual([])
		})
	})

	describe('round-trip contract', () => {
		it('stringify(parse(stringify(v))) is stable for every parser', () => {
			const cases: { parser: AnyCodec; value: unknown }[] = [
				{ parser: paramString(), value: 'hello' },
				{ parser: paramNumber(), value: 42 },
				{ parser: paramBoolean(), value: true },
				{ parser: paramArray(paramNumber()), value: [1, 2, 3] },
				{ parser: paramBigInt(), value: 7n },
			]

			for (const { parser, value } of cases) {
				const first = parser.stringify(value)
				expect(first).not.toBeNull()
				const decoded = parser.parse(first ?? '')
				const second = parser.stringify(decoded)
				expect(second).toBe(first)
			}
		})
	})
})

describe('resolveParser (JSON values)', () => {
	it('round-trips an empty array, arrays of objects, and a plain object', () => {
		const emptyArray = resolveParser([], 'sorting')
		expect(emptyArray.parse(emptyArray.stringify([]) ?? '')).toEqual([])

		const filters = [
			{ id: 'status', value: ['open', 'held'] },
			{ id: 'owner', value: { team: 4 } },
		]
		const arrayCodec = resolveParser(filters, 'columnFilters')
		const encodedFilters = arrayCodec.stringify(filters)
		expect(encodedFilters).toBe(JSON.stringify(filters))
		expect(arrayCodec.parse(encodedFilters ?? '')).toEqual(filters)

		const pagination = { pageIndex: 2, pageSize: 50, cursor: { after: 'r-8', directions: ['next'] } }
		const objectCodec = resolveParser({ pageIndex: 0 }, 'pagination')
		const encodedPagination = objectCodec.stringify(pagination)
		expect(encodedPagination).toBe(JSON.stringify(pagination))
		expect(objectCodec.parse(encodedPagination ?? '')).toEqual(pagination)
	})

	it('rejects malformed JSON and values with the wrong root type', () => {
		expect(() => resolveParser([], 'sorting').parse('{')).toThrow()
		expect(() => resolveParser([], 'sorting').parse('{"id":"name"}')).toThrow()
		expect(() => resolveParser({}, 'pagination').parse('[')).toThrow()
		expect(() => resolveParser({}, 'pagination').parse('[1,2]')).toThrow()
	})

	it('rejects unsupported, cyclic, and non-finite JSON values when writing', () => {
		const codec = resolveParser({}, 'filters')
		expect(() => codec.stringify({ value: Number.NaN })).toThrow(/non-finite/)
		expect(() => codec.stringify({ value: Number.POSITIVE_INFINITY })).toThrow(/non-finite/)
		expect(() => codec.stringify({ value: 1n })).toThrow(/bigint/)
		expect(() => codec.stringify({ value: () => undefined })).toThrow(/function/)
		const circular: Record<string, unknown> = {}
		circular.self = circular
		expect(() => codec.stringify(circular)).toThrow(/circular/)
	})

	it('keeps the existing primitive-array encoding', () => {
		const codec = resolveParser(['a', 'b'], 'tags')
		expect(codec.stringify(['a', 'b'])).toBe('a,b')
		expect(codec.parse('a,b')).toEqual(['a', 'b'])
		expect(codec.stringify([])).toBe('')
		expect(codec.parse('')).toEqual([])
	})
})
