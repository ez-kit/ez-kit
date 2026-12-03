/** Override the asynchronous read deadline for one restore. Null disables the deadline. */
export type RestoreCallOptions = { timeoutMs?: number | null }

export type RestoreState = 'idle' | 'pending' | 'ready' | 'error' | 'timeout'

export type PersistStatus = {
	restore: RestoreState
	write: 'idle' | 'pending' | 'error' | 'blocked'
	dirty: boolean
	writeBlocked: 'future-version' | null
	error: unknown
}

export type RestoreResult = { status: RestoreState; error?: unknown }

/** Convert one URL query value between its string representation and store value. */
export type Parser<T> = {
	parse(raw: string): T
	stringify?(value: T): string | null
	equals?(a: T, b: T): boolean
}
