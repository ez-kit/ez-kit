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
			<div className='mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14'>
				<h1 className='text-4xl font-semibold tracking-tight'>Releases</h1>
				<p className='mt-4 text-fd-muted-foreground'>No releases have been published yet.</p>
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
