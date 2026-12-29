import { SourceMutationCancelledError } from '../source-errors'

type HistoryMode = 'push' | 'replace'
type Patch = ReadonlyMap<string, string | null>
type Edit = {
	owner: symbol | undefined
	patch: Patch
	history: HistoryMode
	resolve(): void
	reject(error: unknown): void
}

type UrlDriver = {
	read(): URLSearchParams
	pending(): boolean
	commit(query: URLSearchParams, history: HistoryMode): void | Promise<void>
	subscribe(listener: () => void): () => void
}

export type QueryPort = ReturnType<typeof createUrlPort>

export function createUrlPort(driver: UrlDriver) {
	let queued: Edit[] = []
	let sent: Edit[] = []

	function project(edits: Edit[]) {
		const params = driver.read()
		for (const { patch } of edits)
			for (const [key, value] of patch) {
				if (value === null) params.delete(key)
				else params.set(key, value)
			}
		return params
	}

	// A replace can supersede a push still loading, but must never repeat an already committed push.
	function flush() {
		if (!queued.length) return
		const batch = driver.pending() ? [...sent, ...queued] : queued
		queued = []
		const previous = sent
		sent = batch
		function finish(failed: boolean, error?: unknown) {
			if (sent === batch) sent = []
			for (const edit of batch) {
				// A newer command that inherited this edit owns its acknowledgement.
				if (sent.includes(edit)) continue
				if (!failed) edit.resolve()
				else edit.reject(error)
			}
		}
		try {
			const result = driver.commit(project(batch), batch.some((edit) => edit.history === 'push') ? 'push' : 'replace')
			if (result)
				void result.then(
					() => {
						finish(false)
					},
					(error: unknown) => {
						finish(true, error)
					},
				)
			else finish(false)
		} catch (error) {
			sent = previous
			finish(true, error)
		}
	}

	function discard(owner?: symbol) {
		const keep = (edit: Edit) => {
			if (owner !== undefined && owner !== edit.owner) return true
			edit.reject(new SourceMutationCancelledError())
			return false
		}
		queued = queued.filter(keep)
		// Withdraw ownership without changing a router transition already in progress.
		sent.splice(0, sent.length, ...sent.filter(keep))
	}

	return {
		get: () => new Map(project([...sent, ...queued])),
		set(patch: Patch, history: HistoryMode = 'replace', owner?: symbol) {
			return new Promise<void>((resolve, reject) => {
				if (!queued.length) queueMicrotask(flush)
				queued.push({ patch, history, owner, resolve, reject })
			})
		},
		discard,
		subscribe(listener: () => void) {
			return driver.subscribe(() => {
				discard()
				listener()
			})
		},
	}
}
