import { defineConfig } from 'tsup'

export default defineConfig({
	entry: {
		index: 'src/index.ts',
		'history/index': 'src/history/index.ts',
		'persist/index': 'src/persist/index.ts',
		'persist/url/react-router': 'src/persist/url/react-router.ts',
	},
	format: ['esm'],
	dts: true,
	sourcemap: true,
	clean: true,
	external: ['react', 'react-dom', 'zustand', 'react-router'],
})
