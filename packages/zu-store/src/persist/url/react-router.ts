'use client'

import { createReactRouterPersistProvider, reactRouterAdapter } from '@ez-kit/store-persist/url/react-router'
import { createElement } from 'react'

import { zustandPort } from '../port'

import type { RouterPersistProps } from '@ez-kit/store-persist/url/react-router'
import type { StoreApi } from 'zustand/vanilla'

const Provider = createReactRouterPersistProvider(
	() => reactRouterAdapter.usePort().port,
	zustandPort,
	(store) => store.getInitialState(),
)

export function ReactRouterPersistProvider<State extends object>(props: RouterPersistProps<StoreApi<State>, State>) {
	return createElement(Provider, props)
}

export { reactRouterAdapter }
