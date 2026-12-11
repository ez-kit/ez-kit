import { readFileSync, writeFileSync } from 'node:fs'

const readJson = (relativePath) => JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8'))
const { version } = readJson('../../packages/overlay/react/package.json')
const { dependencies } = readJson('./package.json')
const homepage = process.env.VERCEL_PROJECT_PRODUCTION_URL
	? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
	: readJson('../../site.config.json').siteUrl

const variants = [
	{ name: 'overlay-react', source: 'radix', label: 'Radix UI' },
	{ name: 'overlay-react-baseui', source: 'baseui', label: 'Base UI' },
	{ name: 'overlay-react-react-aria', source: 'react-aria', label: 'React Aria' },
]

const items = variants.map(({ name, source, label }) => {
	const files = [`${source}/overlay.tsx`, 'shared/project-presence.ts']
	if (source !== 'radix') files.push('shared/base-presence.ts')
	return {
		name,
		type: 'registry:block',
		title: `Overlay React for ${label}`,
		description: `Overlay sessions for a shadcn project's Dialog, AlertDialog, Sheet and Drawer with ${label}.`,
		dependencies: [`@ez-kit/overlay-react@^${version}`, `zustand@${dependencies.zustand}`],
		registryDependencies: [],
		files: files.map((file) => ({
			path: `shadcn/overlay-react/${file}`,
			type: 'registry:component',
			target: `components/overlay-react/${source === 'radix' ? file.replace(/^radix\//u, '') : file}`,
		})),
	}
})

const manifest = { $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'ez-kit', homepage, items }
writeFileSync(new URL('./registry.json', import.meta.url), `${JSON.stringify(manifest, null, '\t')}\n`)
