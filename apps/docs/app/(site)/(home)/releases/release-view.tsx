import { micromark } from 'micromark'
import Link from 'next/link'

import { formatReleaseDate } from '@/lib/releases'

import type { Release } from '@/lib/releases'

type ReleaseViewProps = {
	release: Release
	releases: Release[]
}

export function ReleaseView({ release, releases }: ReleaseViewProps) {
	const { publishedAt, pullRequest, packages } = release
	return (
		<div className='mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-14'>
			<article className='min-w-0'>
				<h1 className='text-4xl font-semibold tracking-tight'>
					<time dateTime={publishedAt}>{formatReleaseDate(publishedAt)}</time>
				</h1>
				<div className='mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm text-fd-muted-foreground'>
					{pullRequest && (
						<a
							href={`https://github.com/ez-kit/ez-kit/pull/${pullRequest}`}
							className='underline underline-offset-4 hover:text-fd-foreground'
						>
							Pull request #{pullRequest}
						</a>
					)}
					<a
						href='#release-history'
						className='underline underline-offset-4 hover:text-fd-foreground lg:hidden'
					>
						Browse release history
					</a>
				</div>
				<div className='mt-8 space-y-8'>
					{packages.map(({ name, version, notes }) => (
						<section
							key={`${name}@${version}`}
							className='border-t pt-6'
						>
							<h2 className='flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl font-semibold'>
								<span className='min-w-0 wrap-break-word'>{name}</span>
								<span className='rounded-md bg-fd-secondary px-2 py-0.5 font-mono text-sm text-fd-secondary-foreground'>
									{version}
								</span>
							</h2>
							{notes && (
								<div
									className='prose mt-4 max-w-none wrap-break-word'
									dangerouslySetInnerHTML={{ __html: micromark(notes) }}
								/>
							)}
						</section>
					))}
				</div>
			</article>
			<aside
				className='min-w-0 self-start lg:sticky lg:top-20'
				aria-labelledby='release-history'
			>
				<h2
					id='release-history'
					tabIndex={-1}
					className='mb-3 scroll-mt-20 text-sm font-semibold'
				>
					Release history
				</h2>
				<nav aria-labelledby='release-history'>
					<ol className='space-y-0.5 border-s border-fd-border ps-2 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto'>
						{releases.map(({ id, pullRequest, publishedAt }, index) => (
							<li key={id}>
								<Link
									href={index === 0 ? '/releases' : `/releases/${id}`}
									prefetch={false}
									aria-current={id === release.id ? 'page' : undefined}
									className='flex items-baseline justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fd-ring aria-[current=page]:bg-fd-accent aria-[current=page]:font-medium aria-[current=page]:text-fd-foreground'
								>
									<time dateTime={publishedAt}>{formatReleaseDate(publishedAt)}</time>
									<span className='text-xs tabular-nums text-fd-muted-foreground'>
										{pullRequest ? `#${pullRequest}` : id.slice(0, 7)}
									</span>
								</Link>
							</li>
						))}
					</ol>
				</nav>
			</aside>
		</div>
	)
}
