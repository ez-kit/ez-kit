import { DocsPage } from 'fumadocs-ui/layouts/notebook/page'
import { notFound } from 'next/navigation'

import { PackageChangelogView } from '@/components/releases/package-changelog-view'
import { ReleaseView } from '@/components/releases/release-view'
import { docsReleasesHref, formatReleaseDate, getDocsReleaseParams, getDocsReleaseSections } from '@/lib/releases'

import type { Metadata } from 'next'

export const dynamicParams = false
export const generateStaticParams = getDocsReleaseParams

type DocsReleasesPageProps = PageProps<'/docs/[section]/releases/[[...entry]]'>

async function getSectionRelease({ params }: DocsReleasesPageProps) {
	const [{ section, entry = [] }, sections] = await Promise.all([params, getDocsReleaseSections()])
	const data = sections.get(section)
	if (!data || entry.length > 2) notFound()

	const [id, version] = entry
	const onlyPackage = data.packages.size === 1 ? data.packages.values().next().value : undefined
	const history = id ? data.packages.get(id) : onlyPackage
	if (history) {
		const release = version ? history.find((item) => item.version === version) : history[0]
		if (!release) notFound()
		return { type: 'package' as const, release, history }
	}

	const release = id ? data.batches.find((batch) => batch.id === id) : data.batches[0]
	if (version || (id && !release)) notFound()
	if (!release) return { type: 'empty' as const }
	return {
		type: 'batch' as const,
		release,
		batches: data.batches,
		basePath: docsReleasesHref(section),
		packageNames: [...data.packages.values()].flatMap(([latest]) => (latest ? [latest.name] : [])).sort(),
	}
}

export async function generateMetadata(props: DocsReleasesPageProps): Promise<Metadata> {
	const page = await getSectionRelease(props)
	if (page.type === 'package') return { title: `${page.release.name} ${page.release.version} changelog | ez-kit` }
	if (page.type === 'batch') return { title: `${formatReleaseDate(page.release.publishedAt)} | ez-kit Releases` }
	return { title: 'Releases | ez-kit' }
}

export default async function DocsReleasesPage(props: DocsReleasesPageProps) {
	const page = await getSectionRelease(props)
	return (
		<DocsPage
			full
			breadcrumb={{ enabled: false }}
			footer={{ enabled: false }}
			className='p-0 md:p-0 xl:p-0'
		>
			{page.type === 'package' && (
				<PackageChangelogView
					release={page.release}
					history={page.history}
				/>
			)}
			{page.type === 'batch' && (
				<ReleaseView
					release={page.release}
					releases={page.batches}
					basePath={page.basePath}
					packageNames={page.packageNames}
				/>
			)}
			{page.type === 'empty' && (
				<div className='px-5 py-10 sm:px-8 sm:py-14'>
					<h1 className='text-4xl font-semibold tracking-tight'>Releases</h1>
					<p className='mt-4 text-fd-muted-foreground'>No releases have been published yet.</p>
				</div>
			)}
		</DocsPage>
	)
}
