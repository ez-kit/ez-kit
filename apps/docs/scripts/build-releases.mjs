import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const output = new URL('../.releases.json', import.meta.url)
const repository = 'https://github.com/ez-kit/ez-kit'

function git(cwd, ...args) {
	return execFileSync('git', args, {
		cwd,
		encoding: 'utf8',
		maxBuffer: 16 * 1024 * 1024,
		stdio: ['ignore', 'pipe', 'pipe'],
	})
}

function gitIfPresent(cwd, ...args) {
	try {
		return git(cwd, ...args)
	} catch (error) {
		if (error.status === 128) return undefined
		throw error
	}
}

function readBatches(cwd, ref) {
	// The first parent is the published history. A merge's diff is the version PR as landed.
	const history = git(
		cwd,
		'log',
		'--first-parent',
		'--diff-merges=first-parent',
		'--reverse',
		'--no-renames',
		'--format=%x1e%H%x09%s',
		'--name-only',
		ref,
		'--',
		':(glob)packages/**/CHANGELOG.md',
	)
	const seen = new Set()
	return history
		.split('\x1e')
		.filter(Boolean)
		.map((entry) => {
			const [header, ...paths] = entry.trim().split('\n')
			const [commit, subject] = header.split('\t', 2)
			const pullRequest = /(?:^Merge pull request #(\d+)|\(#(\d+)\)$)/.exec(subject)
			const number = pullRequest?.[1] ?? pullRequest?.[2]
			const packages = []
			for (const path of paths.filter(Boolean)) {
				const manifest = gitIfPresent(cwd, 'show', `${commit}:${dirname(path)}/package.json`)
				const changelog = gitIfPresent(cwd, 'show', `${commit}:${path}`)
				if (!manifest || !changelog) continue

				const { name, version, private: isPrivate } = JSON.parse(manifest)
				if (isPrivate) continue
				const tag = `${name}@${version}`
				const sections = changelog.split(/^## +/m).slice(1)
				const section = sections.find((part) => part.split('\n', 1)[0].trim() === version)
				if (!section || seen.has(tag)) continue

				seen.add(tag)
				const newline = section.indexOf('\n')
				const notes = newline === -1 ? '' : section.slice(newline + 1).trim()
				packages.push({ name, version, notes })
			}
			return { id: number ?? commit.slice(0, 12), pullRequest: number, packages }
		})
}

function readPublishedHistory() {
	const ref = process.env.VERCEL_ENV === 'production' ? 'HEAD' : 'refs/remotes/origin/main'
	if (
		gitIfPresent(root, 'rev-parse', '--is-shallow-repository')?.trim() === 'false' &&
		gitIfPresent(root, 'rev-parse', '--verify', ref)
	) {
		return readBatches(root, ref)
	}

	// Vercel can supply a shallow checkout. Read main in a temporary clone in that case.
	const checkout = mkdtempSync(join(tmpdir(), 'ez-kit-releases-'))
	try {
		git(checkout, 'clone', '--bare', '--single-branch', '--branch', 'main', '--no-tags', `${repository}.git`, '.')
		const commit = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_GIT_COMMIT_SHA : undefined
		return readBatches(checkout, commit ?? 'main')
	} finally {
		rmSync(checkout, { recursive: true, force: true })
	}
}

async function npmPublicationTimes(name) {
	const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
		signal: AbortSignal.timeout(15_000),
	})
	if (response.status === 404) return {}
	if (!response.ok) throw new Error(`Could not read npm publication dates for ${name} (${response.status})`)
	return (await response.json()).time
}

const batches = readPublishedHistory()
const names = new Set(batches.flatMap(({ packages }) => packages.map(({ name }) => name)))
const publicationTimes = new Map(
	await Promise.all([...names].map(async (name) => [name, await npmPublicationTimes(name)])),
)
const releases = []

for (const batch of batches) {
	const packages = batch.packages.flatMap((entry) => {
		const publishedAt = publicationTimes.get(entry.name)?.[entry.version]
		return publishedAt ? [{ ...entry, publishedAt }] : []
	})
	if (!packages.length) continue

	const publishedAt = packages
		.map((entry) => entry.publishedAt)
		.sort()
		.at(-1)
	packages.sort((a, b) => a.name.localeCompare(b.name))
	releases.push({ ...batch, packages, publishedAt })
}

releases.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
writeFileSync(output, `${JSON.stringify(releases)}\n`)
console.log(`Built ${releases.length} releases`)
