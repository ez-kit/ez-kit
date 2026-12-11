import { defineConfig } from 'tsup'

export default defineConfig({
	entry: {
		index: 'src/index.ts',
		'adapters/heroui': 'src/adapters/heroui.tsx',
		'adapters/shadcn': 'src/adapters/shadcn.tsx',
		'adapters/hooks': 'src/adapters/hooks.ts',
	},
	splitting: true,
	format: ['esm'],
	dts: true,
	sourcemap: true,
	clean: true,
	banner: { js: "'use client'" },
})
