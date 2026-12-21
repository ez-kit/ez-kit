import type { FieldState } from '@ez-kit/data-grid-core'

type Draft = { value: string; parsed: unknown }
type SessionFields = { source: object; columns: object; fields: Map<string, Draft> }

const fieldsBySession = new WeakMap<object, WeakMap<object, SessionFields>>()

/** Keep only the spelling of a value. The edit feature still owns the parsed value and errors. */
export function inlineInputText(
	table: { store: object; options: { data: object; columns: object } },
	session: object,
	field: string,
	parsed: unknown,
): NonNullable<FieldState['inputText']> {
	const { data, columns } = table.options
	const find = () => fieldsBySession.get(table.store)?.get(session)
	return {
		get value() {
			const entry = find()
			if (entry?.source !== data || entry.columns !== columns) return undefined
			const previous = entry.fields.get(field)
			return previous && Object.is(previous.parsed, parsed) ? previous.value : undefined
		},
		set: (raw, nextParsed) => {
			let sessions = fieldsBySession.get(table.store)
			if (!sessions) {
				sessions = new WeakMap()
				fieldsBySession.set(table.store, sessions)
			}
			let entry = sessions.get(session)
			if (entry?.source !== data || entry.columns !== columns) {
				entry = { source: data, columns, fields: new Map() }
				sessions.set(session, entry)
			}
			entry.fields.set(field, { value: raw, parsed: nextParsed })
		},
	}
}
