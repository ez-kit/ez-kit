'use client'

import { FullSearchTrigger, SearchTrigger } from 'fumadocs-ui/layouts/shared/slots/search-trigger'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { FullSearchTriggerProps, SearchTriggerProps } from 'fumadocs-ui/layouts/shared/slots/search-trigger'

function ReleasesLink() {
	const pathname = usePathname()
	const active = pathname === '/releases' || pathname.startsWith('/releases/')
	return (
		<Link
			href='/releases'
			aria-current={active ? 'location' : undefined}
			className='shrink-0 rounded-md px-2 py-1 text-sm font-medium text-fd-muted-foreground hover:text-fd-foreground aria-[current=location]:text-fd-primary'
		>
			Releases
		</Link>
	)
}

export function FullSearchWithReleases(props: FullSearchTriggerProps) {
	return (
		<div
			data-site-search=''
			className='my-auto hidden w-full min-w-0 max-w-md items-center justify-end gap-2 md:flex'
		>
			<ReleasesLink />
			<FullSearchTrigger {...props} />
		</div>
	)
}

export function SearchWithReleases(props: SearchTriggerProps) {
	return (
		<div className='flex shrink-0 items-center'>
			<ReleasesLink />
			<SearchTrigger {...props} />
		</div>
	)
}
