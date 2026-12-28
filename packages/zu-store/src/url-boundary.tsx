import { capabilitiesOf } from '@ez-kit/store-core'

import type { ProviderPersistOptions, StorePlugin } from '@ez-kit/store-core'
import type { ComponentType, PropsWithChildren, ReactElement } from 'react'

// The router adapter owns the boundary. Ordinary stores need no router dependency.
export function withUrlBoundary<P extends PropsWithChildren<{ persist?: ProviderPersistOptions }>>(
	Owner: (props: P) => ReactElement,
	useStore: () => object,
) {
	function Content({ children, enabled }: PropsWithChildren<{ enabled: boolean }>) {
		const plugin:
			(StorePlugin<object> & { UrlBoundary?: ComponentType<PropsWithChildren<{ enabled: boolean }>> }) | undefined =
			capabilitiesOf(useStore()).find((p) => p.name === 'snapshotPersist')
		const Boundary = plugin?.UrlBoundary
		return Boundary ? <Boundary enabled={enabled}>{children}</Boundary> : <>{children}</>
	}
	return function Provider(props: P) {
		return (
			<Owner {...props}>
				<Content enabled={props.persist?.url !== false}>{props.children}</Content>
			</Owner>
		)
	}
}
