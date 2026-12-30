import { DesignSystem } from './design-system'

import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: 'Design system | ez-kit',
	description: 'Internal reference for the ez-kit visual system and reusable interface patterns.',
	robots: { index: false, follow: false },
}

export default function DesignSystemPage() {
	return <DesignSystem />
}
