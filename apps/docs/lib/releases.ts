import 'server-only'

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { cache } from 'react'

export type Release = {
	id: string
	pullRequest?: string
	publishedAt: string
	packages: { name: string; version: string; notes: string }[]
}

export const getReleases = cache(async (): Promise<Release[]> => {
	const data = await readFile(join(process.cwd(), '.releases.json'), 'utf8')
	return JSON.parse(data) as Release[]
})

const releaseDate = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' })

export function formatReleaseDate(publishedAt: string): string {
	return releaseDate.format(new Date(publishedAt))
}
