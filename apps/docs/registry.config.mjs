import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { generateRegistryManifest } from '../../scripts/generate-shadcn-registry-manifest.mjs'

const pkgDir = fileURLToPath(new URL('.', import.meta.url))
const readJson = (relativePath) => JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8'))
const { version } = readJson('../../packages/overlay/react/package.json')
const { dependencies } = readJson('./package.json')
const homepage = process.env.VERCEL_PROJECT_PRODUCTION_URL
	? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
	: readJson('../../site.config.json').siteUrl

generateRegistryManifest({
	pkgDir,
	registryName: 'ez-kit',
	homepage,
	srcDir: 'components/overlay-react',
	items: [
		{
			name: 'overlay-react',
			type: 'registry:block',
			title: 'Overlay React',
			description: 'Provider-scoped Dialog, AlertDialog, Sheet and Drawer for shadcn.',
			dependencies: [
				`@ez-kit/overlay-react@^${version}`,
				`radix-ui@${dependencies['radix-ui']}`,
				`vaul@${dependencies.vaul}`,
				`zustand@${dependencies.zustand}`,
			],
			registryDependencies: [],
			typeByTopDir: {},
			fileTypeOverrides: { 'styles.css': 'registry:file' },
			targetPrefix: 'components/overlay-react',
			rootFiles: ['overlay.tsx', 'styles.css'],
		},
	],
})
