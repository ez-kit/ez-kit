import type { LoadingState } from '../../types'

export const INITIAL_LOADING_STATE: LoadingState = {
	isPending: false,
	isFetching: false,
	isError: false,
	error: null,
}

const LOADING_FLAGS = ['isPending', 'isFetching', 'isError'] as const
const LOADING_KEYS = [...LOADING_FLAGS, 'error'] as const

/** Complete only the fields that belong to loading. An explicit undefined error is retained. */
export function completeLoading(input: object | undefined): LoadingState {
	const loading = { ...INITIAL_LOADING_STATE }
	if (!input) return loading
	for (const key of LOADING_KEYS) {
		if (key in input) Object.assign(loading, { [key]: (input as LoadingState)[key] })
	}
	return loading
}

export function sameLoading(previous: unknown, next: LoadingState): boolean {
	if (typeof previous !== 'object' || previous === null || Object.keys(previous).length !== LOADING_KEYS.length)
		return false
	const before = previous as Partial<LoadingState>
	return LOADING_KEYS.every((key) => Object.hasOwn(before, key) && Object.is(before[key], next[key]))
}

/** Warn about another library's status object when none of the loading flags is present. */
export function describeUnrecognisedLoading(loading: object, field = 'state.loading'): string | undefined {
	if (LOADING_FLAGS.some((flag) => flag in loading)) return undefined
	const foreign = Object.keys(loading).filter((key) => !Object.hasOwn(INITIAL_LOADING_STATE, key))
	if (foreign.length === 0) return undefined
	return (
		`[data-grid] \`${field}\` received an object with unrecognised key(s) ` +
		`${foreign.map((key) => `"${key}"`).join(', ')} and none of \`isPending\`, \`isFetching\`, \`isError\`, ` +
		`so the grid will never show a loading state. Map your data library's status onto those fields.`
	)
}
