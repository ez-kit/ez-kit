'use client'

import { attachSnapshotPersistence } from '@ez-kit/store-persist'

import { zustandPort } from './port'

import type { PersistConfiguration, SnapshotControls } from '@ez-kit/store-persist'
import type { StateCreator, StoreMutatorIdentifier } from 'zustand/vanilla'

declare module 'zustand/vanilla' {
	/* eslint-disable @typescript-eslint/consistent-type-definitions -- declaration merging requires interface */
	interface StoreMutators<S, A> {
		'ez-kit/persist': S & { persist: A }
	}
	/* eslint-enable @typescript-eslint/consistent-type-definitions */
}

export function persist<
	State extends object,
	Value extends object = object,
	Before extends [StoreMutatorIdentifier, unknown][] = [],
	After extends [StoreMutatorIdentifier, unknown][] = [],
>(
	init: StateCreator<State, [...Before, ['ez-kit/persist', SnapshotControls]], After>,
	options: PersistConfiguration<NoInfer<State>, Value>,
): StateCreator<State, Before, [['ez-kit/persist', SnapshotControls], ...After]> {
	const creator: StateCreator<State> = (set, get, api) => {
		const initial = (init as unknown as StateCreator<State>)(set, get, api)
		const persist = attachSnapshotPersistence(api, zustandPort, initial, options)
		Object.defineProperty(api, 'persist', { value: persist })
		return initial
	}
	return creator as unknown as StateCreator<State, Before, [['ez-kit/persist', SnapshotControls], ...After]>
}

export {
	createJSONStorage,
	localStorageAdapter,
	sessionStorageAdapter,
	snapshotStorageKey,
	type Awaitable,
	type PersistBinding,
	type SnapshotControls,
	type SnapshotPersistOptions,
	type SnapshotStorage,
	type StoredSnapshot,
	type StringStorage,
} from '@ez-kit/store-persist'

export {
	FutureVersionError,
	SourceMutationCancelledError,
	type PersistStatus,
	type RestoreCallOptions,
	type RestoreResult,
	type RestoreState,
} from '@ez-kit/store-persist'
