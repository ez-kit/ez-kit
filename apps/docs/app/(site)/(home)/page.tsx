import Link from 'next/link'

import { FormShowcase } from '@/components/landing/FormShowcase'
import { Hero } from '@/components/landing/Hero'
import { LandingReveals } from '@/components/landing/LandingReveals'
import { PackageCards } from '@/components/landing/PackageCards'
import { CallToAction } from '@/components/site/call-to-action'
import { FeatureCard } from '@/components/site/feature-card'
import { Section } from '@/components/site/section'
import { SectionHeader } from '@/components/site/section-header'
import { buttonVariants } from '@/components/ui/button'

export default function LandingPage() {
	return (
		<LandingReveals>
			<Hero />
			<FormShowcase />
			<PackageCards />
			<Section
				variant='muted'
				className='border-t border-border border-b-0'
				containerClassName='grid gap-block md:grid-cols-2'
			>
				<SectionHeader
					className='max-w-md'
					eyebrow='Designed to fit'
					title='Your stack, your interface.'
					description='Keep the behavior you need and choose how it looks. Start with a ready-made integration or compose your own.'
					reveal
				/>
				<div className='grid gap-3'>
					{(
						[
							['01', 'Shared behavior', 'Build on the same underlying logic.'],
							['02', 'React integration', 'Connect it to your application.'],
							['03', 'Your UI kit', 'Use a supported kit or bring your own.'],
						] as const
					).map(([number, title, description], index) => (
						<FeatureCard
							key={number}
							data-reveal='scroll'
							data-reveal-step={index}
							number={number}
							title={title}
							description={description}
						/>
					))}
				</div>
			</Section>
			<CallToAction
				title='Ready to build?'
				description='Find the right starting point for your project.'
				reveal
			>
				<Link
					href='/docs'
					className={buttonVariants({ size: 'lg' })}
				>
					Read the docs →
				</Link>
				<Link
					href='https://github.com/ez-kit/ez-kit'
					className={buttonVariants({ size: 'lg', variant: 'outline' })}
				>
					GitHub ↗
				</Link>
			</CallToAction>
		</LandingReveals>
	)
}
