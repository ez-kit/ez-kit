import { readFileSync, writeFileSync } from 'node:fs'

const readJson = (relativePath) => JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8'))
const { version } = readJson('../../packages/overlay/react/package.json')
const { dependencies } = readJson('./package.json')
const homepage = process.env.VERCEL_PROJECT_PRODUCTION_URL
	? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
	: readJson('../../site.config.json').siteUrl

const variants = [
	{ name: 'overlay-react', source: 'radix', label: 'Radix UI', packages: ['radix-ui', 'vaul'] },
	{ name: 'overlay-react-baseui', source: 'baseui', label: 'Base UI', packages: ['@base-ui/react'] },
	{
		name: 'overlay-react-react-aria',
		source: 'react-aria',
		label: 'React Aria',
		packages: ['react-aria-components', '@base-ui/react'],
	},
]

// Each item is self-contained. Base UI and React Aria intentionally ship identical shared files
// under the same targets, so both variants can be installed from the same registry.
const sharedFiles = ['shared/base-drawer.tsx', 'shared/base-presence.ts', 'shared/parts.tsx']
const items = variants.map(({ name, source, label, packages }) => {
	const files = [`${source}/overlay.tsx`, 'styles.css', ...(source === 'radix' ? [] : sharedFiles)]
	return {
		name,
		type: 'registry:block',
		title: `Overlay React for ${label}`,
		description: `Provider-scoped Dialog, AlertDialog, Sheet and Drawer for shadcn with ${label}.`,
		dependencies: [
			`@ez-kit/overlay-react@^${version}`,
			...[...packages, 'zustand'].map((pkg) => {
				const range = dependencies[pkg]
				if (!range) throw new Error(`Missing docs dependency for registry item ${name}: ${pkg}`)
				return `${pkg}@${range}`
			}),
		],
		registryDependencies: [],
		files: files.map((file) => ({
			path: `shadcn/overlay-react/${file}`,
			type: file.endsWith('.css') ? 'registry:file' : 'registry:component',
			target: `components/overlay-react/${source === 'radix' ? file.replace(/^radix\//u, '') : file}`,
		})),
	}
})

const manifest = { $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'ez-kit', homepage, items }
writeFileSync(new URL('./registry.json', import.meta.url), `${JSON.stringify(manifest, null, '\t')}\n`)
