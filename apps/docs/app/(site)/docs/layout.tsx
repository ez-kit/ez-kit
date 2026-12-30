import { DocsLayout } from 'fumadocs-ui/layouts/notebook'

import { DocsPackageMenu } from '@/components/docs-package-menu'
import { DocsThemeSelect } from '@/components/docs-theme-select'
import { NavigationHighlight, PackageSelection, SidebarSelection } from '@/components/navigation-highlight'
import { getDocsReleaseParams } from '@/lib/releases'

import { baseOptions, packageLinks } from '../../../lib/layout.shared'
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
			slots={{ ...options.slots, themeSwitch: DocsThemeSelect }}
			links={[
				...packageLinks.map((link) => ({
					...link,
					on: 'nav' as const,
					text: (
						<>
							{link.text}
							<PackageSelection link={link} />
						</>
					),
				})),
				{ type: 'custom', on: 'menu', children: <DocsPackageMenu /> },
			]}
			nav={{ ...options.nav, mode: 'top', children: <DocsPackageMenu compact /> }}
			sidebar={{
				footer: <SidebarSelection />,
			}}
			containerProps={{
				className: styles.container,
			}}
		>
			<NavigationHighlight />
			{children}
		</DocsLayout>
	)
}
