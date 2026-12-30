import { HomeLayout } from 'fumadocs-ui/layouts/home'

import { LandingHeader } from '@/components/landing/LandingHeader'
import { SiteFooter } from '@/components/layouts/site-footer'

import { baseOptions } from '../../../lib/layout.shared'

import type { ReactNode } from 'react'

type HomeGroupLayoutProps = {
	children: ReactNode
}

export default function HomeGroupLayout({ children }: HomeGroupLayoutProps) {
	const options = baseOptions()
	return (
		<HomeLayout
			{...options}
			nav={{ ...options.nav, transparentMode: 'always' }}
			slots={{ ...options.slots, header: LandingHeader }}
		>
			{children}
			<SiteFooter />
		</HomeLayout>
	)
}
