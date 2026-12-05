import { notFound } from 'next/navigation'

import { ReleaseView } from '@/components/releases/release-view'
import { formatReleaseDate, getReleases } from '@/lib/releases'

import type { Metadata } from 'next'

export const dynamicParams = false

type ReleasePageProps = { params: Promise<{ id: string }> }

export async function generateStaticParams() {
	return (await getReleases()).map(({ id }) => ({ id }))
}

async function getRelease({ params }: ReleasePageProps) {
	const [{ id }, releases] = await Promise.all([params, getReleases()])
	const release = releases.find((entry) => entry.id === id)
	if (!release) notFound()
	return { release, releases }
}

export async function generateMetadata(props: ReleasePageProps): Promise<Metadata> {
	const {
		release: { publishedAt, pullRequest },
	} = await getRelease(props)
	return { title: `${formatReleaseDate(publishedAt)}${pullRequest ? ` · #${pullRequest}` : ''} | ez-kit Releases` }
}

export default async function ReleasePage(props: ReleasePageProps) {
	const { release, releases } = await getRelease(props)
	return (
		<ReleaseView
			release={release}
			releases={releases}
		/>
	)
}
