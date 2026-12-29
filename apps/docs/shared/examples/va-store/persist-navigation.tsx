'use client'

import { createContextStore } from '@ez-kit/va-store'
import { persist, persistStatus } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/va-store/persist/url/react-router'
import { useState } from 'react'
import { createMemoryRouter, NavigationType, RouterProvider, useBlocker, useLocation, useNavigate } from 'react-router'
import { proxy, useSnapshot } from 'valtio'

import { Button } from '@/components/ui/button'

const storage = createSearchParamsStorage({ history: 'push' })
const pages = createContextStore(() => persist(proxy({ page: 1 }), { storage }))

function Pager() {
	const store = pages.useStore()
	const page = pages.useSelector((state) => state.page)
	const { write, dirty } = useSnapshot(persistStatus(store))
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
							// eslint-disable-next-line react-hooks/immutability -- Valtio proxies are mutable.
							store.page += 1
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
