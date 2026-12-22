import type { OverlayApi } from './types'

export const attachOverlay = Symbol('attachOverlay')

/** Commands that an application can import and attach to one mounted provider. */
export type OverlayInstance = OverlayApi & {
	readonly [attachOverlay]: (api: OverlayApi) => () => void
}

export function createOverlay(): OverlayInstance {
	let mounted: OverlayApi | undefined

	function getApi() {
		if (!mounted) {
			throw new Error(
				'[@ez-kit/overlay-react] Mount an OverlayProvider with this overlay instance before using its commands.',
			)
		}
		return mounted
	}

	return {
		open(Component, ...args) {
			return getApi().open(Component, ...args)
		},
		closeAll(reason) {
			getApi().closeAll(reason)
		},
		[attachOverlay](api) {
			if (mounted) {
				throw new Error(
					'[@ez-kit/overlay-react] An overlay instance can be attached to only one mounted OverlayProvider.',
				)
			}
			mounted = api
			return () => {
				mounted = undefined
			}
		},
	}
}
