'use client'

import { attachSnapshotPersistence, snapshotControls } from '@ez-kit/store-persist'
import { proxy } from 'valtio'

import { valtioPort } from './port'

import type { PersistConfiguration, SnapshotControls } from '@ez-kit/store-persist'

export function persist<State extends object, Value extends object = object>(
	store: State,
	options: PersistConfiguration<NoInfer<State>, Value>,
): State {
	attachSnapshotPersistence(store, valtioPort, store, options)
	return store
}

type SnapshotStatus = ReturnType<SnapshotControls['status']['getState']>

const statusByStore = new WeakMap<object, SnapshotStatus>()

export function persistStatus(store: object): Readonly<SnapshotStatus> {
	const existing = statusByStore.get(store)
	if (existing) return existing
	const { status } = snapshotControls(store)
	const state = proxy({ ...status.getState() })
	status.subscribe((next) => Object.assign(state, next))
	statusByStore.set(store, state)
	return state
}

export {
	createJSONStorage,
	localStorageAdapter,
	sessionStorageAdapter,
	snapshotStorageKey,
	snapshotControls as persistControls,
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
