#!/usr/bin/env node

import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { checkCss } from './design-tokens/css.mjs'
import { checkSource } from './design-tokens/source.mjs'

const DOCS_DIR = fileURLToPath(new URL('../', import.meta.url))
const SCOPED_DIRS = new Set(['app', 'components', 'hooks', 'lib'])
const SOURCE_EXTENSIONS = new Set(['.cjs', '.cts', '.js', '.jsx', '.mjs', '.mts', '.ts', '.tsx'])

function normalizedRelative(file) {
	return path.relative(DOCS_DIR, file).split(path.sep).join('/')
}

function isWithinDocs(file) {
	const relative = path.relative(DOCS_DIR, file)
	return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative)
}

function isScopedFile(file) {
	if (!isWithinDocs(file)) return false
	const relative = normalizedRelative(file)
	const [root] = relative.split('/')
	if (!SCOPED_DIRS.has(root)) return false
	if (
		root === 'app' &&
		new Set(['app/palette.css', 'app/theme.css', 'app/typography.css', 'app/geometry.css']).has(relative)
	) {
		return false
	}
	const extension = path.extname(file).toLowerCase()
	return extension === '.css' || SOURCE_EXTENSIONS.has(extension)
}

async function collectFiles(directory) {
	const entries = await readdir(directory, { withFileTypes: true })
	const files = []
	for (const entry of entries) {
		const absolute = path.join(directory, entry.name)
		if (entry.isDirectory()) {
			files.push(...(await collectFiles(absolute)))
		} else if (entry.isFile() && isScopedFile(absolute)) {
			files.push(absolute)
		}
	}
	return files
}

function resolveArgument(argument, cwd) {
	if (path.isAbsolute(argument)) return path.resolve(argument)
	const fromCwd = path.resolve(cwd, argument)
	if (isWithinDocs(fromCwd)) return fromCwd
	return path.resolve(DOCS_DIR, argument)
}

async function checkFile(file) {
	let source
	try {
		source = await readFile(file, 'utf8')
	} catch (error) {
		return [{ line: 1, message: `Could not read file: ${error.message}` }]
	}

	const extension = path.extname(file).toLowerCase()
	return extension === '.css' ? checkCss(file, source) : checkSource(file, source)
}

export async function runDesignTokenCheck(args = process.argv.slice(2), cwd = process.cwd()) {
	let files
	if (args.length > 0) {
		files = [...new Set(args.map((argument) => resolveArgument(argument, cwd)).filter(isScopedFile))]
	} else {
		files = []
		for (const directory of SCOPED_DIRS) {
			files.push(...(await collectFiles(path.join(DOCS_DIR, directory))))
		}
	}

	files.sort((left, right) => normalizedRelative(left).localeCompare(normalizedRelative(right)))
	const diagnostics = []
	for (const file of files) {
		for (const error of await checkFile(file)) {
			diagnostics.push(`${normalizedRelative(file)}:${error.line}: ${error.message}`)
		}
	}

	if (diagnostics.length > 0) {
		process.stderr.write(`${diagnostics.join('\n')}\n`)
		return 1
	}
	return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	process.exitCode = await runDesignTokenCheck()
}
