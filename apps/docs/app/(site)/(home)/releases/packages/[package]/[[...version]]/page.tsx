import { notFound, permanentRedirect } from 'next/navigation'

import { PackageChangelogView } from '@/components/releases/package-changelog-view'
import { getPackageChangelogs, packageChangelogHref } from '@/lib/releases'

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
	return { release, history, requestedVersion }
}

export async function generateMetadata(props: PackageChangelogPageProps): Promise<Metadata> {
	const { release } = await getPackageRelease(props)
	return { title: `${release.name} ${release.version} changelog | ez-kit` }
}

export default async function PackageChangelogPage(props: PackageChangelogPageProps) {
	const { release, history, requestedVersion } = await getPackageRelease(props)
	const href = packageChangelogHref(release.name, requestedVersion)
	if (href.startsWith('/docs/')) permanentRedirect(href)
	return (
		<PackageChangelogView
			release={release}
			history={history}
		/>
	)
}
