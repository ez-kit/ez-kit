// @vitest-environment node
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const packagesRoot = fileURLToPath(new URL('../../../packages/', import.meta.url))
const consumerSource = `
import { createJSONStorage, localStorageAdapter } from '@ez-kit/zu-store/persist'
import { sessionStorageAdapter } from '@ez-kit/va-store/persist'
import { createSearchParamsStorage as createZuUrl } from '@ez-kit/zu-store/persist/url/react-router'
import { createSearchParamsStorage as createVaUrl } from '@ez-kit/va-store/persist/url/react-router'
import type { PersistBinding } from '@ez-kit/va-store/persist'

export function createPreferencesStorage() {
  return createJSONStorage<{ width: number }>(localStorageAdapter())
}
export const session = sessionStorageAdapter()
export const zuUrl = createZuUrl()
export const vaUrl = createVaUrl({ history: 'push' })
export const custom: PersistBinding<{ width: number }> = {
  read: () => ({ state: { width: 320 } }),
  write: () => undefined,
  remove: () => undefined,
}
`

function diagnostics(program: ts.Program, emitted: ts.EmitResult): string {
	return ts.formatDiagnosticsWithColorAndContext([...ts.getPreEmitDiagnostics(program), ...emitted.diagnostics], {
		getCanonicalFileName: (file) => file,
		getCurrentDirectory: () => packagesRoot,
		getNewLine: () => '\n',
	})
}

describe('portable public helper declarations', () => {
	it('emits and consumes inferred storage declarations using only public binding entries', () => {
		const directory = mkdtempSync(join(tmpdir(), 'ezkit-public-declarations-'))
		try {
			const modules = join(directory, 'node_modules', '@ez-kit')
			mkdirSync(modules, { recursive: true })
			for (const name of ['zu-store', 'va-store']) symlinkSync(join(packagesRoot, name), join(modules, name), 'dir')
			const library = join(directory, 'library.ts')
			writeFileSync(library, consumerSource)
			const options: ts.CompilerOptions = {
				strict: true,
				exactOptionalPropertyTypes: true,
				target: ts.ScriptTarget.ES2022,
				module: ts.ModuleKind.ESNext,
				moduleResolution: ts.ModuleResolutionKind.Bundler,
				skipLibCheck: true,
				types: [],
				declaration: true,
				emitDeclarationOnly: true,
				noEmitOnError: true,
				outDir: join(directory, 'declarations'),
			}
			const program = ts.createProgram([library], options)
			expect(diagnostics(program, program.emit())).toBe('')
			const declaration = readFileSync(join(directory, 'declarations', 'library.d.ts'), 'utf8')
			expect(declaration).not.toContain('node_modules')
			expect(declaration).not.toContain(packagesRoot)
			// Consume the emitted contract without access to its implementation or workspace aliases.
			rmSync(library)
			writeFileSync(join(directory, 'library.d.ts'), declaration)
			const consumer = join(directory, 'consumer.ts')
			writeFileSync(
				consumer,
				`import { createPreferencesStorage, session, zuUrl, vaUrl, custom } from './library'
export const preferences = createPreferencesStorage().bind('prefs')
export const sessionRead = session.getItem('prefs')
export const routeKinds = [zuUrl.kind, vaUrl.kind]
export const customRead = custom.read()
`,
			)
			const downstream = ts.createProgram([consumer], { ...options, outDir: join(directory, 'downstream') })
			expect(diagnostics(downstream, downstream.emit())).toBe('')
		} finally {
			rmSync(directory, { recursive: true, force: true })
		}
	})
})
