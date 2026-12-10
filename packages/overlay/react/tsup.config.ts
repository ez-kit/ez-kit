import { defineConfig } from 'tsup'

export default defineConfig({
	entry: {
		index: 'src/index.ts',
		'adapters/heroui': 'src/adapters/heroui.ts',
		'adapters/shadcn': 'src/adapters/shadcn.ts',
	},
	splitting: true,
	format: ['esm'],
	dts: true,
	sourcemap: true,
	clean: true,
	banner: { js: "'use client'" },
})
