/** The capability handle is never part of a history step. */
export const HISTORY_KEY = 'history'

export function projectHistoryState<TState extends object, TSlice>(
	state: TState,
	partialize?: (state: TState) => TSlice,
): TState | TSlice {
	let projection = state
	if (HISTORY_KEY in state) {
		const { [HISTORY_KEY]: _history, ...rest } = state
		// Copy through the tracked snapshot so React observes the reads. Class selectors also need inherited accessors.
		if (partialize) Reflect.setPrototypeOf(rest, Reflect.getPrototypeOf(state))
		projection = rest as TState
	}
	return partialize ? partialize(projection) : projection
}

/**
 * The `partialize` each history sub-store was built with, so `useTimeline` can shape `current` like
 * a step. Kept here rather than on the sub-store's state because that state is public: a reader
 * there would be API, and a function nobody but this package's own hook should call.
 */
const sliceReaders = /* @__PURE__ */ new WeakMap<object, (state: never) => unknown>()

export function registerSliceReader(history: object, partialize: (state: never) => unknown): void {
	sliceReaders.set(history, partialize)
}

/** `history`'s slice of `state` — the state itself when the store was built without `partialize`. */
export function readSlice(history: object, state: object): unknown {
	const partialize = sliceReaders.get(history) as ((state: object) => unknown) | undefined
	return projectHistoryState(state, partialize)
}
