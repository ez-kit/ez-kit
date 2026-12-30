import Image from 'next/image'

import { FullSearchWithReleases, SearchWithReleases } from '@/components/search-with-releases'

import type { BaseLayoutProps, MainItemType } from 'fumadocs-ui/layouts/shared'

export const packageLinks: MainItemType[] = [
	{ text: 'Data Grid', url: '/docs/data-grid', active: 'nested-url' },
	{ text: 'Form', url: '/docs/form', active: 'nested-url' },
	{ text: 'Overlay', url: '/docs/overlay-react', active: 'nested-url' },
	{ text: 'QC', url: '/docs/qc-react', active: 'nested-url' },
	{ text: 'Query', url: '/docs/query-react', active: 'nested-url' },
	{ text: 'Zu Store', url: '/docs/zu-store', active: 'nested-url' },
	{ text: 'Va Store', url: '/docs/va-store', active: 'nested-url' },
	{ text: 'TWC', url: '/docs/twc', active: 'nested-url' },
]

export function baseOptions(): BaseLayoutProps {
	return {
		githubUrl: 'https://github.com/ez-kit/ez-kit',
		nav: {
			title: (
				<span className='inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-heading text-xl font-black tracking-tight leading-none text-foreground'>
					<Image
						src='/icon.svg'
						alt=''
						width={36}
						height={19}
					/>
					<span data-wordmark=''>ez-kit</span>
				</span>
			),
		},
		slots: { searchTrigger: { full: FullSearchWithReleases, sm: SearchWithReleases } },
		links: packageLinks,
	}
}
