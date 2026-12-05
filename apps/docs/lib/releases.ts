import 'server-only'

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { cache } from 'react'

type PackageVersion = { name: string; version: string; publishedAt: string; notes: string }
export type PackageRelease = PackageVersion & { releaseId: string }

export type Release = {
	id: string
	pullRequest?: string
	publishedAt: string
	packages: PackageVersion[]
}

export const getReleases = cache(async (): Promise<Release[]> => {
	const data = await readFile(join(process.cwd(), '.releases.json'), 'utf8')
	return JSON.parse(data) as Release[]
})

function packageSlug(name: string) {
	return name.replace(/^@ez-kit\//, '')
}

const docsReleaseSections = ['data-grid', 'form', 'qc-react', 'query-react', 'zu-store', 'va-store', 'twc'] as const

function packageSection(slug: string): (typeof docsReleaseSections)[number] | undefined {
	if (slug.startsWith('data-grid-')) return 'data-grid'
	if (slug.startsWith('form-')) return 'form'
	if (slug === 'babel-plugin-twc') return 'twc'
	if (slug === 'store-core' || slug === 'store-persist') return 'zu-store'
	return docsReleaseSections.find((section) => section === slug)
}

export function docsReleasesHref(section: string) {
	return `/docs/${section}/releases`
}

export function packageChangelogHref(name: string, version?: string) {
	const slug = packageSlug(name)
	const section = packageSection(slug)
	const base = section ? docsReleasesHref(section) : '/releases/packages'
	return [base, encodeURIComponent(slug), ...(version ? [encodeURIComponent(version)] : [])].join('/')
}

export const getPackageChangelogs = cache(async () => {
	const changelogs = new Map<string, PackageRelease[]>()
	for (const release of await getReleases()) {
		for (const entry of release.packages) {
			const slug = packageSlug(entry.name)
			const version = { ...entry, releaseId: release.id }
			const history = changelogs.get(slug)
			if (history) history.push(version)
			else changelogs.set(slug, [version])
		}
	}
	for (const history of changelogs.values()) {
		history.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
	}
	return changelogs
})

export const getDocsReleaseSections = cache(async () => {
	const [releases, changelogs] = await Promise.all([getReleases(), getPackageChangelogs()])
	return new Map<string, { batches: Release[]; packages: Map<string, PackageRelease[]> }>(
		docsReleaseSections.map((section) => {
			const packages = new Map([...changelogs].filter(([slug]) => packageSection(slug) === section))
			const batches = releases.flatMap((release) => {
				const sectionPackages = release.packages.filter(({ name }) => packages.has(packageSlug(name)))
				return sectionPackages.length ? [{ ...release, packages: sectionPackages }] : []
			})
			return [section, { batches, packages }] as const
		}),
	)
})

export const getDocsReleaseParams = cache(async () =>
	Array.from(await getDocsReleaseSections()).flatMap(([section, { batches, packages }]) => [
		{ section, entry: [] as string[] },
		...batches.map(({ id }) => ({ section, entry: [id] })),
		...Array.from(packages).flatMap(([slug, history]) => [
			{ section, entry: [slug] },
			...history.map(({ version }) => ({ section, entry: [slug, version] })),
		]),
	]),
)

const releaseDate = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' })

export function formatReleaseDate(publishedAt: string): string {
	return releaseDate.format(new Date(publishedAt))
}
