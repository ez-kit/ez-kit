import { micromark } from 'micromark'
import Link from 'next/link'

import { PageHeader } from '@/components/layouts/page-header'

import type { ReactNode } from 'react'

type ReleaseLayoutProps = {
	title: string
	history: { href: string; label: ReactNode; detail: ReactNode; current: boolean }[]
	children: ReactNode
}

export function ReleaseLayout({ title, history, children }: ReleaseLayoutProps) {
	return (
		<div className='mx-auto grid w-full max-w-6xl gap-block article-padding lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-14'>
			<article className='min-w-0'>{children}</article>
			<aside
				className='min-w-0 self-start lg:sticky lg:top-20'
				aria-labelledby='release-history'
			>
				<h2
					id='release-history'
					tabIndex={-1}
					className='mb-3 scroll-mt-20 text-sm font-semibold'
				>
					{title}
				</h2>
				<nav aria-labelledby='release-history'>
					<ol className='space-y-0.5 border-s border-fd-border ps-2 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto'>
						{history.map(({ href, label, detail, current }) => (
							<li key={href}>
								<Link
									href={href}
									prefetch={false}
									aria-current={current ? 'page' : undefined}
									className='flex items-baseline justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fd-ring aria-[current=page]:bg-fd-accent aria-[current=page]:font-medium aria-[current=page]:text-fd-foreground'
								>
									{label}
									<span className='text-xs tabular-nums text-fd-muted-foreground'>{detail}</span>
								</Link>
							</li>
						))}
					</ol>
				</nav>
			</aside>
		</div>
	)
}

export function ReleaseHistoryLink({ children }: { children: ReactNode }) {
	return (
		<a
			href='#release-history'
			className='underline underline-offset-4 hover:text-fd-foreground lg:hidden'
		>
			{children}
		</a>
	)
}

export function EmptyReleases() {
	return (
		<>
			<PageHeader title='Releases' />
			<p className='mt-4 text-fd-muted-foreground'>No releases have been published yet.</p>
		</>
	)
}

export function ReleaseNotes({ notes }: { notes: string }) {
	if (!notes) return null
	return (
		<div
			className='prose mt-4 max-w-none wrap-break-word'
			dangerouslySetInnerHTML={{ __html: micromark(notes) }}
		/>
	)
}
