import { DocsLayout } from 'fumadocs-ui/layouts/notebook'

import { SidebarHighlight } from '@/components/sidebar-highlight'
import { getDocsReleaseParams } from '@/lib/releases'

import { baseOptions } from '../../../lib/layout.shared'
import { source } from '../../../lib/source'

import styles from './styles.module.css'

import type { ReactNode } from 'react'

type DocsGroupLayoutProps = {
	children: ReactNode
}

export default async function DocsGroupLayout({ children }: DocsGroupLayoutProps) {
	const options = baseOptions()
	const releaseParams = await getDocsReleaseParams()
	const tree: typeof source.pageTree = {
		...source.pageTree,
		children: source.pageTree.children.map((node) => {
			if (node.type !== 'folder' || !node.root) return node
			const rootUrl = node.index?.url ?? node.children.find((child) => child.type === 'page')?.url

			// Fumadocs scopes the sidebar by exact page-tree paths, including version URLs.
			const releasePages = releaseParams
				.filter(({ section }) => rootUrl === `/docs/${section}`)
				.map(({ section, entry }) => ({
					type: 'page' as const,
					name: 'Releases',
					url: ['/docs', section, 'releases', ...entry].join('/'),
				}))
			const [first, ...rest] = node.children
			return { ...node, children: [...(first ? [first] : []), ...releasePages, ...rest] }
		}),
	}
	return (
		<DocsLayout
			tree={tree}
			{...options}
			nav={{ ...options.nav, mode: 'top' }}
			sidebar={{
				className: '',
			}}
			containerProps={{
				className: styles.container,
			}}
		>
			<SidebarHighlight />
			{children}
		</DocsLayout>
	)
}
