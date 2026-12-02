'use client'

import { ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { MemoryRouter } from 'react-router'

import { ListControls } from './persist-combined/controls'
import { listStore } from './persist-combined/store'

function ListRoute() {
	return (
		<ReactRouterPersistProvider
			store={listStore.useStore()}
			params={['q']}
		>
			<ListControls />
		</ReactRouterPersistProvider>
	)
}

export default function PersistCombinedExample() {
	return (
		<MemoryRouter initialEntries={['/products?q=boots']}>
			<listStore.Provider>
				<ListRoute />
			</listStore.Provider>
		</MemoryRouter>
	)
}
