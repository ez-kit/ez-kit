'use client'

import { ReactRouterPersistProvider } from '@ez-kit/va-store/persist/url/react-router'
import { MemoryRouter } from 'react-router'

import { FilterControls } from './persist-url/controls'
import { filters } from './persist-url/store'

function ProductFilters() {
	return (
		<ReactRouterPersistProvider
			store={filters.useStore()}
			params={['q', 'page']}
		>
			<FilterControls />
		</ReactRouterPersistProvider>
	)
}

export default function PersistUrlExample() {
	return (
		<MemoryRouter initialEntries={['/products?q=boots&page=2']}>
			<filters.Provider>
				<ProductFilters />
			</filters.Provider>
		</MemoryRouter>
	)
}
