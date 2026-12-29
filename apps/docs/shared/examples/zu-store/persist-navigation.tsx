'use client'

import { createContextStore } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { useState } from 'react'
import { createMemoryRouter, NavigationType, RouterProvider, useBlocker, useLocation, useNavigate } from 'react-router'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import { Button } from '@/components/ui/button'

const storage = createSearchParamsStorage({ history: 'push' })
const pages = createContextStore(() => createStore<{ page: number }>()(persist(() => ({ page: 1 }), { storage })))

function Pager() {
	const store = pages.useStore()
	const page = pages.useSelector((state) => state.page)
	const { write, dirty } = useStore(store.persist.status)
	const location = useLocation()
	const navigate = useNavigate()
	const blocker = useBlocker(({ historyAction }) => historyAction === NavigationType.Push)

	return (
		<div className='space-y-3'>
			<p>
				Current URL <code>{location.pathname + location.search}</code>
			</p>
			<p aria-live='polite'>
				Page {page} · Write {write} · Dirty {String(dirty)}
			</p>
			{blocker.state === 'blocked' ? (
				<>
					<p>
						Requested URL <code>{blocker.location.pathname + blocker.location.search}</code>
					</p>
					<div className='flex flex-wrap gap-2'>
						<Button
							type='button'
							onClick={blocker.proceed}
						>
							Allow
						</Button>
						<Button
							type='button'
							variant='outline'
							onClick={blocker.reset}
						>
							Cancel
						</Button>
					</div>
				</>
			) : (
				<div className='flex flex-wrap gap-2'>
					<Button
						type='button'
						onClick={() => {
							store.setState({ page: page + 1 })
						}}
					>
						Next page
					</Button>
					<Button
						type='button'
						variant='outline'
						onClick={() => void navigate(-1)}
					>
						Back
					</Button>
					<Button
						type='button'
						variant='outline'
						onClick={() => void navigate(1)}
					>
						Forward
					</Button>
				</div>
			)}
		</div>
	)
}

function Products() {
	return (
		<ReactRouterPersistProvider>
			<pages.Provider>
				<Pager />
			</pages.Provider>
		</ReactRouterPersistProvider>
	)
}

export default function Example() {
	const [router] = useState(() =>
		createMemoryRouter([{ path: '/products', Component: Products }], {
			initialEntries: ['/products?page=1'],
		}),
	)
	return <RouterProvider router={router} />
}
