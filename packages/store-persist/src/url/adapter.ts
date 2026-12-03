export type UrlHistory = 'push' | 'replace'

type UrlDriver = {
	read(): URLSearchParams
	commit(next: URLSearchParams, history: UrlHistory): void | Promise<void>
	subscribe(listener: () => void): () => void
}

export type QueryPort = {
	get(): ReadonlyMap<string, string>
	set(patch: ReadonlyMap<string, string | null>, history?: UrlHistory): void | Promise<void>
	subscribe(listener: () => void): () => void
}

/** Merge query edits while earlier router navigations are still pending. */
export function createUrlPort(driver: UrlDriver): QueryPort {
	type Navigation = { signature: string; patch: ReadonlyMap<string, string | null> }
	let observed: string | null = null
	const pending: Navigation[] = []
	function signature(params: URLSearchParams): string {
		const sorted = new URLSearchParams(params)
		sorted.sort()
		return sorted.toString()
	}
	function applyPatch(params: URLSearchParams, patch: ReadonlyMap<string, string | null>): void {
		for (const [key, value] of patch) {
			if (value === null) params.delete(key)
			else params.set(key, value)
		}
	}
	function read(): URLSearchParams {
		const actual = new URLSearchParams(driver.read())
		const nextObserved = signature(actual)
		if (observed !== null && nextObserved !== observed) {
			// An intermediate own acknowledgement must not erase edits submitted after it.
			let acknowledged = -1
			for (let index = pending.length - 1; index >= 0; index--) {
				if (pending[index]?.signature === nextObserved) {
					acknowledged = index
					break
				}
			}
			if (acknowledged < 0) pending.length = 0
			else pending.splice(0, acknowledged + 1)
		}
		observed = nextObserved
		for (const navigation of pending) applyPatch(actual, navigation.patch)
		return actual
	}
	return {
		get: () => new Map(read()),
		set(patch, history = 'replace') {
			const params = read()
			applyPatch(params, patch)
			const navigation: Navigation = { signature: signature(params), patch }
			pending.push(navigation)
			const fail = (error: unknown): never => {
				const index = pending.indexOf(navigation)
				if (index >= 0) pending.splice(index, 1)
				throw error
			}
			try {
				const result = driver.commit(params, history)
				if (result !== undefined) return Promise.resolve(result).catch(fail)
			} catch (error) {
				fail(error)
			}
		},
		subscribe(onChange) {
			return driver.subscribe(() => {
				pending.length = 0
				observed = null
				onChange()
			})
		},
	}
}
