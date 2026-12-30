import Link from 'next/link'

import { Section } from '@/components/site/section'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { GridPreview } from './GridPreview'
import styles from './landing.module.css'

export function Hero() {
	return (
		<Section
			className={cn(styles.hero, 'relative overflow-hidden border-b border-border bg-background px-gutter py-0')}
			containerClassName='relative grid items-center gap-block py-section'
		>
			<div
				aria-hidden='true'
				className={styles.aurora}
			/>
			<div
				aria-hidden='true'
				className={styles.gridGlow}
			/>
			<div className='max-w-3xl'>
				<p
					data-reveal='load'
					className='mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-subtle px-3 py-1 text-xs font-semibold text-link'
				>
					<span className='h-1.5 w-1.5 rounded-full bg-primary' /> Open source tools for React
				</p>
				<h1
					data-reveal='load'
					data-reveal-step={1}
					className='type-display text-foreground'
				>
					Build more.{' '}
					<span className={styles.techText}>
						<span className={styles.techFill}>Wire less.</span>
						<svg
							className={styles.techOutline}
							aria-hidden='true'
							viewBox='0 0 340 85'
							preserveAspectRatio='none'
						>
							<text
								x='0'
								y='68'
								textLength='330'
								lengthAdjust='spacingAndGlyphs'
							>
								Wire less.
							</text>
						</svg>
					</span>
				</h1>
				<p
					data-reveal='load'
					data-reveal-step={2}
					className='mt-6 max-w-lg type-lead text-muted-foreground'
				>
					Composable data grids, forms, and state tools that fit your React stack — and the UI kit you already use.
				</p>
				<div
					data-reveal='load'
					data-reveal-step={3}
					className='mt-8 flex flex-wrap gap-3'
				>
					<Link
						href='/docs/data-grid/getting-started'
						className={buttonVariants({ size: 'lg' })}
					>
						Get started <span aria-hidden='true'>→</span>
					</Link>
					<a
						href='#explore'
						className={buttonVariants({ size: 'lg', variant: 'outline' })}
					>
						Explore the toolkit
					</a>
				</div>
				<ul
					data-reveal='load'
					data-reveal-step={3}
					className='mt-8 flex flex-wrap gap-x-4 gap-y-1 type-small text-muted-foreground'
				>
					{['TypeScript-first', 'Built for composition', 'Open source'].map((feature) => (
						<li
							key={feature}
							className='flex items-center gap-2'
						>
							<span
								aria-hidden='true'
								className='text-primary'
							>
								✳
							</span>
							{feature}
						</li>
					))}
				</ul>
			</div>
			<GridPreview />
		</Section>
	)
}
