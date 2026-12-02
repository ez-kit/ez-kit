'use client'

import { ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { MemoryRouter } from 'react-router'

import { ListControls } from './persist-combined/controls'
import { listStore } from './persist-combined/store'

export default function Example() {
	return (
		<MemoryRouter initialEntries={['/products?q=boots']}>
			<ReactRouterPersistProvider>
				<listStore.Provider>
					<ListControls />
				</listStore.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>
	)
}
