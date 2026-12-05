import Link from 'next/link'
import { notFound } from 'next/navigation'

import { formatReleaseDate, getPackageChangelogs, packageChangelogHref } from '@/lib/releases'

import { ReleaseHistoryLink, ReleaseLayout, ReleaseNotes } from '../../../release-layout'

import type { Metadata } from 'next'

export const dynamicParams = false

type PackageChangelogPageProps = { params: Promise<{ package: string; version?: string[] }> }

export async function generateStaticParams() {
	const changelogs = await getPackageChangelogs()
	return Array.from(changelogs, ([slug, history]) => [
		{ package: slug, version: [] },
		...history.map(({ version }) => ({ package: slug, version: [version] })),
	]).flat()
}

async function getPackageRelease({ params }: PackageChangelogPageProps) {
	const [{ package: slug, version = [] }, changelogs] = await Promise.all([params, getPackageChangelogs()])
	if (version.length > 1) notFound()
	const history = changelogs.get(slug)
	const [requestedVersion] = version
	const release = requestedVersion ? history?.find((entry) => entry.version === requestedVersion) : history?.[0]
	if (!history || !release) notFound()
	return { release, history }
}

export async function generateMetadata(props: PackageChangelogPageProps): Promise<Metadata> {
	const { release } = await getPackageRelease(props)
	return { title: `${release.name} ${release.version} changelog | ez-kit` }
}

export default async function PackageChangelogPage(props: PackageChangelogPageProps) {
	const { release, history } = await getPackageRelease(props)
	return (
		<ReleaseLayout
			title='Version history'
			history={history.map(({ name, version, publishedAt }, index) => ({
				href: packageChangelogHref(name, index === 0 ? undefined : version),
				label: <span className='font-mono'>{version}</span>,
				detail: <time dateTime={publishedAt}>{formatReleaseDate(publishedAt)}</time>,
				current: version === release.version,
			}))}
		>
			<h1 className='text-4xl font-semibold tracking-tight wrap-break-word'>{release.name}</h1>
			<div className='mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm text-fd-muted-foreground'>
				<span className='rounded-md bg-fd-secondary px-2 py-0.5 font-mono text-fd-secondary-foreground'>
					{release.version}
				</span>
				<time dateTime={release.publishedAt}>{formatReleaseDate(release.publishedAt)}</time>
				<Link
					href={`/releases/${release.releaseId}`}
					className='underline underline-offset-4 hover:text-fd-foreground'
				>
					View release
				</Link>
				<ReleaseHistoryLink>Browse version history</ReleaseHistoryLink>
			</div>
			<div className='mt-8 border-t pt-2'>
				{release.notes ? (
					<ReleaseNotes notes={release.notes} />
				) : (
					<p className='mt-4 text-sm text-fd-muted-foreground'>No release notes for this version.</p>
				)}
			</div>
		</ReleaseLayout>
	)
}
