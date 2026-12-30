import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { generateOGImage } from 'fumadocs-ui/og'

import { appName } from './shared'

// ImageResponse renders outside the browser, without the site's stylesheet.
const mark = readFileSync(join(process.cwd(), 'app/icon.svg'), 'utf8')
const icon = `data:image/svg+xml;base64,${Buffer.from(mark).toString('base64')}`
const brand = /fill="([^"]+)"/.exec(mark)?.[1]

export function pagePreview(title = appName, description?: string) {
	// Reserve room for the mark when the title wraps onto a second line.
	const limit = title.length > 24 ? 72 : 136
	const summary =
		description && description.length > limit ? `${description.slice(0, limit).replace(/\s+\S*$/, '')}…` : description
	return generateOGImage({
		title,
		description: summary,
		site: appName,
		icon: (
			// eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders an embedded SVG directly.
			<img
				src={icon}
				width={90}
				height={48}
				alt=''
			/>
		),
		...(brand && { primaryColor: brand }),
		primaryTextColor: 'white',
	})
}
