import { Section } from './section'
import { SectionHeader } from './section-header'

import type { ReactNode } from 'react'

export type CallToActionProps = {
	title: ReactNode
	description: ReactNode
	children: ReactNode
	reveal?: boolean
}

export function CallToAction({ title, description, children, reveal = false }: CallToActionProps) {
	return (
		<Section className='text-center'>
			<SectionHeader
				align='center'
				title={title}
				description={description}
				reveal={reveal}
			/>
			<div
				{...(reveal ? { 'data-reveal': 'scroll' as const, 'data-reveal-step': 2 } : {})}
				className='mt-7 flex flex-wrap justify-center gap-3'
			>
				{children}
			</div>
		</Section>
	)
}
