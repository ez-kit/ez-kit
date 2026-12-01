'use client'

import { createReactRouterPersistProvider, reactRouterAdapter } from '@ez-kit/store-persist/url/react-router'
import { createElement } from 'react'

import { valtioPort } from '../port'

import type { RouterPersistProps } from '@ez-kit/store-persist/url/react-router'

const Provider = createReactRouterPersistProvider(
	() => reactRouterAdapter.usePort().port,
	valtioPort,
	(store) => store,
)

export function ReactRouterPersistProvider<State extends object>(props: RouterPersistProps<State, State>) {
	return createElement(Provider, props)
}

export { reactRouterAdapter }
