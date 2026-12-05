'use client'

/* eslint-disable react-hooks/immutability -- Valtio proxies are mutable. */
import { useId } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { filters } from './store'

export function FilterControls() {
	const store = filters.useStore()
	const { q, page } = filters.useSnapshot()
	const id = useId()
	const location = useLocation()
	const navigate = useNavigate()

	return (
		<div className='space-y-3'>
			<label htmlFor={id}>Search</label>
			<Input
				id={id}
				value={q}
				onChange={(event) => {
					store.q = event.target.value
					store.page = 1
				}}
			/>
			<p>
				Page {page} · URL <code>{location.pathname + location.search}</code>
			</p>
			<div className='flex flex-wrap items-center gap-3'>
				<Button
					type='button'
					onClick={() => {
						store.page += 1
					}}
				>
					Next page
				</Button>
				<Link to='/products?q=shoes&page=3'>Open shared filters</Link>
				<Button
					type='button'
					variant='outline'
					onClick={() => void navigate(-1)}
				>
					Back in demo
				</Button>
			</div>
		</div>
	)
}
