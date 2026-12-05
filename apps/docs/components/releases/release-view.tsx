import Link from 'next/link'

import { formatReleaseDate, packageChangelogHref } from '@/lib/releases'

import { ReleaseHistoryLink, ReleaseLayout, ReleaseNotes } from './release-layout'

import type { Release } from '@/lib/releases'

type ReleaseViewProps = {
	release: Release
	releases: Release[]
	basePath?: string
	packageNames?: string[]
}

export function ReleaseView({ release, releases, basePath = '/releases', packageNames }: ReleaseViewProps) {
	const { publishedAt, pullRequest, packages } = release
	return (
		<ReleaseLayout
			title='Release history'
			history={releases.map(({ id, pullRequest, publishedAt }, index) => ({
				href: index === 0 ? basePath : `${basePath}/${id}`,
				label: <time dateTime={publishedAt}>{formatReleaseDate(publishedAt)}</time>,
				detail: pullRequest ? `#${pullRequest}` : id.slice(0, 7),
				current: id === release.id,
			}))}
		>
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
				<ReleaseHistoryLink>Browse release history</ReleaseHistoryLink>
			</div>
			{packageNames && (
				<nav
					aria-label='Package changelogs'
					className='mt-5 flex flex-wrap gap-2'
				>
					{packageNames.map((name) => (
						<Link
							key={name}
							href={packageChangelogHref(name)}
							className='rounded-md border px-2.5 py-1 text-sm text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-foreground'
						>
							{name}
						</Link>
					))}
				</nav>
			)}
			<div className='mt-8 space-y-8'>
				{packages.map(({ name, version, notes }) => (
					<section
						key={`${name}@${version}`}
						className='border-t pt-6'
					>
						<h2 className='flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl font-semibold'>
							<Link
								href={packageChangelogHref(name, version)}
								className='min-w-0 wrap-break-word underline decoration-fd-border underline-offset-4 hover:decoration-current'
							>
								{name}
							</Link>
							<span className='rounded-md bg-fd-secondary px-2 py-0.5 font-mono text-sm text-fd-secondary-foreground'>
								{version}
							</span>
						</h2>
						<ReleaseNotes notes={notes} />
					</section>
				))}
			</div>
		</ReleaseLayout>
	)
}
