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
		nav: { title: 'ez-kit' },
		slots: { searchTrigger: { full: FullSearchWithReleases, sm: SearchWithReleases } },
		links: packageLinks,
	}
}
