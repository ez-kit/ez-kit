'use client'

import { ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { MemoryRouter } from 'react-router'

import { FilterControls } from './persist-url/controls'
import { filters } from './persist-url/store'

export default function Example() {
	return (
		<MemoryRouter initialEntries={['/products?q=boots&page=2']}>
			<ReactRouterPersistProvider>
				<filters.Provider>
					<FilterControls />
				</filters.Provider>
			</ReactRouterPersistProvider>
		</MemoryRouter>
	)
}
