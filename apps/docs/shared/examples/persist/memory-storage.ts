export function createMemoryStorage<Snapshot>(initial: Snapshot | null) {
	let value = structuredClone(initial)
	let log: readonly string[] = []
	const changes = new Set<() => void>()
	const logListeners = new Set<() => void>()

	function record(operation: string) {
		log = [...log.slice(-5), `${operation}: ${JSON.stringify(value)}`]
		for (const listener of logListeners) listener()
	}

	return {
		storage: {
			read() {
				record('read')
				return structuredClone(value)
			},
			write(snapshot: Snapshot) {
				value = structuredClone(snapshot)
				record('write')
			},
			remove() {
				value = null
				record('remove')
			},
			subscribe(changed: () => void) {
				changes.add(changed)
				return () => {
					changes.delete(changed)
				}
			},
		},
		replace(snapshot: Snapshot) {
			value = structuredClone(snapshot)
			record('external update')
			for (const changed of changes) changed()
		},
		getLog: () => log,
		subscribeLog: (listener: () => void) => {
			logListeners.add(listener)
			return () => {
				logListeners.delete(listener)
			}
		},
	}
}
