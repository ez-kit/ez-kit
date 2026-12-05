import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

import { formatReleaseDate, getReleases } from '@/lib/releases'

import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: 'Releases | ez-kit',
	description: 'Publication history and changelogs for ez-kit packages.',
}

export default async function ReleasesPage() {
	const releases = await getReleases()
	return (
		<div className='mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 sm:py-16'>
			<h1 className='mb-8 text-4xl font-semibold tracking-tight'>Releases</h1>
			<ol className='divide-y rounded-xl border bg-fd-card'>
				{releases.map(({ id, pullRequest, publishedAt, packages }) => (
					<li key={id}>
						<Link
							href={`/releases/${id}`}
							className='flex items-start justify-between gap-4 rounded-lg px-5 py-4 hover:bg-fd-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fd-ring'
						>
							<div className='min-w-0'>
								<div className='flex flex-wrap items-baseline gap-x-2'>
									<time
										className='font-semibold'
										dateTime={publishedAt}
									>
										{formatReleaseDate(publishedAt)}
									</time>
									{pullRequest && <span className='text-xs text-fd-muted-foreground'>#{pullRequest}</span>}
								</div>
								<p className='mt-1 text-sm leading-6 wrap-break-word text-fd-muted-foreground'>
									{packages.map(({ name, version }) => `${name} ${version}`).join(' · ')}
								</p>
							</div>
							<ArrowUpRight
								aria-hidden='true'
								className='mt-1 size-4 shrink-0 text-fd-muted-foreground'
							/>
						</Link>
					</li>
				))}
			</ol>
		</div>
	)
}
