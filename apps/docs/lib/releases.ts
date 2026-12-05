import 'server-only'

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { cache } from 'react'

type PackageVersion = { name: string; version: string; publishedAt: string; notes: string }
type PackageRelease = PackageVersion & { releaseId: string }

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

export function packageChangelogHref(name: string, version?: string) {
	const base = `/releases/packages/${encodeURIComponent(packageSlug(name))}`
	return version ? `${base}/${encodeURIComponent(version)}` : base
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

const releaseDate = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' })

export function formatReleaseDate(publishedAt: string): string {
	return releaseDate.format(new Date(publishedAt))
}
