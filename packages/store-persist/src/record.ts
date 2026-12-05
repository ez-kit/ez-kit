export function validateVersion(version: number): void {
	if (!Number.isSafeInteger(version) || version < 0) throw new Error('[ez-kit/store-persist] Invalid snapshot version')
}

export class FutureVersionError extends Error {
	constructor(readonly keys: readonly string[]) {
		super('[ez-kit/store-persist] Persistence blocked by future-version')
		this.name = 'FutureVersionError'
	}
}
