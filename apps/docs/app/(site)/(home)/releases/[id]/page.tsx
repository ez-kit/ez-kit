import { ArrowLeft } from 'lucide-react'
import { micromark } from 'micromark'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { formatReleaseDate, getReleases } from '@/lib/releases'

import type { Metadata } from 'next'

export const dynamicParams = false

type ReleasePageProps = { params: Promise<{ id: string }> }

export async function generateStaticParams() {
	return (await getReleases()).map(({ id }) => ({ id }))
}

async function getRelease({ params }: ReleasePageProps) {
	const { id } = await params
	const release = (await getReleases()).find((entry) => entry.id === id)
	if (!release) notFound()
	return release
}

export async function generateMetadata(props: ReleasePageProps): Promise<Metadata> {
	const { publishedAt, pullRequest } = await getRelease(props)
	return { title: `${formatReleaseDate(publishedAt)}${pullRequest ? ` · #${pullRequest}` : ''} | ez-kit Releases` }
}

export default async function ReleasePage(props: ReleasePageProps) {
	const { publishedAt, pullRequest, packages } = await getRelease(props)
	return (
		<article className='mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 sm:py-16'>
			<Link
				href='/releases'
				className='inline-flex items-center gap-2 text-sm text-fd-muted-foreground hover:text-fd-foreground'
			>
				<ArrowLeft
					aria-hidden='true'
					className='size-4'
				/>
				All releases
			</Link>
			<h1 className='mt-4 text-4xl font-semibold tracking-tight'>
				<time dateTime={publishedAt}>{formatReleaseDate(publishedAt)}</time>
			</h1>
			{pullRequest && (
				<a
					href={`https://github.com/ez-kit/ez-kit/pull/${pullRequest}`}
					className='mt-3 inline-block text-sm text-fd-muted-foreground underline underline-offset-4 hover:text-fd-foreground'
				>
					Pull request #{pullRequest}
				</a>
			)}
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
	)
}
