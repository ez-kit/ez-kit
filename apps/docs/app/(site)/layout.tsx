import { RootProvider } from 'fumadocs-ui/provider/next'

import { siteUrl } from '@/lib/shared'
import { cn } from '@/lib/utils'

import { heading, sans } from '../fonts'

import '../globals.css'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
	metadataBase: new URL(siteUrl),
	title: 'ez-kit docs',
	description: 'Fumadocs-powered documentation for ez-kit packages.',
}

type RootLayoutProps = {
	children: ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
	return (
		<html
			lang='en'
			className={cn(sans.variable, heading.variable)}
			suppressHydrationWarning
		>
			<body>
				<RootProvider>{children}</RootProvider>
			</body>
		</html>
	)
}
