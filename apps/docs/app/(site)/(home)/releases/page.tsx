import { EmptyReleases } from '@/components/releases/release-layout'
import { ReleaseView } from '@/components/releases/release-view'
import { getReleases } from '@/lib/releases'

import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: 'Releases | ez-kit',
	description: 'Publication history and changelogs for ez-kit packages.',
}

export default async function ReleasesPage() {
	const releases = await getReleases()
	const [latest] = releases
	if (!latest) {
		return (
			<div className='mx-auto w-full max-w-6xl article-padding'>
				<EmptyReleases />
			</div>
		)
	}
	return (
		<ReleaseView
			release={latest}
			releases={releases}
		/>
	)
}
