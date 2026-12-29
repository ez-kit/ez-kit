import { PackageCard } from '@/components/site/package-card'
import { Section } from '@/components/site/section'
import { SectionHeader } from '@/components/site/section-header'

import { UtilityArt } from './UtilityArt'

const PRODUCTS = [
	{
		number: '01',
		art: 'state',
		name: 'State',
		description: 'Create scoped stores and keep application state close to where it belongs.',
		links: [
			{ label: 'Zustand', href: '/docs/zu-store' },
			{ label: 'Valtio', href: '/docs/va-store' },
		],
		tag: 'ZUSTAND + VALTIO',
	},
	{
		number: '02',
		art: 'query',
		name: 'Data fetching',
		description: 'Handle query loading and error states with a declarative React API.',
		links: [{ label: 'Explore data fetching', href: '/docs/query-react' }],
		tag: 'TANSTACK QUERY',
	},
	{
		number: '03',
		art: 'styling',
		name: 'Styling',
		description: 'Compose Tailwind classes and variants with a small, typed API.',
		links: [{ label: 'Explore styling', href: '/docs/twc' }],
		tag: 'TAILWIND CSS',
	},
] as const

export function PackageCards() {
	return (
		<Section
			id='explore'
			className='scroll-mt-20'
		>
			<SectionHeader
				eyebrow='More from ez-kit'
				title='Small tools. A smoother workflow.'
				description='State, data fetching, and styling utilities that fit into the stack you already use.'
				layout='split'
				reveal
			/>
			<div className='mt-block grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
				{PRODUCTS.map((product, index) => (
					<PackageCard
						key={product.name}
						data-reveal='scroll'
						data-reveal-step={index}
						tag={product.tag}
						number={product.number}
						name={product.name}
						description={product.description}
						art={<UtilityArt kind={product.art} />}
						links={product.links}
					/>
				))}
			</div>
		</Section>
	)
}
