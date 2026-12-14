import { describe, expect, it } from 'vitest'

import { inlineInputText } from './inline-input-text'

function grid() {
	return { store: {}, options: { data: [], columns: [] } }
}

describe('inline editor input text', () => {
	it('keeps raw text only within the same grid, session, field and parsed value', () => {
		const first = grid()
		const second = grid()
		const session = {}
		inlineInputText(first, session, 'amount', 1).set('1.', 1)

		expect(inlineInputText(first, session, 'amount', 1).value).toBe('1.')
		expect(inlineInputText(second, session, 'amount', 1).value).toBeUndefined()
		expect(inlineInputText(first, {}, 'amount', 1).value).toBeUndefined()
		expect(inlineInputText(first, session, 'other', 1).value).toBeUndefined()
		expect(inlineInputText(first, session, 'amount', 2).value).toBeUndefined()

		first.options.data = []
		expect(inlineInputText(first, session, 'amount', 1).value).toBeUndefined()
	})
})
