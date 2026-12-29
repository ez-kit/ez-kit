'use client'

import { useTheme } from 'next-themes'
import { useState, useSyncExternalStore } from 'react'

import { FeatureStatus } from '@/components/feature-matrix.data'
import { PageHeader } from '@/components/layouts/page-header'
import { CodeBlock } from '@/components/site/code-block'
import { FeatureCard } from '@/components/site/feature-card'
import { PackageCard } from '@/components/site/package-card'
import { PreviewPanel } from '@/components/site/preview-panel'
import { Section } from '@/components/site/section'
import { SectionHeader } from '@/components/site/section-header'
import { SegmentedControl } from '@/components/site/segmented-control'
import { StatusBadge } from '@/components/site/status-badge'
import { Surface } from '@/components/site/surface'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

const brandColors = [
	['orange-50', 'var(--ez-orange-50)'],
	['orange-100', 'var(--ez-orange-100)'],
	['orange-300', 'var(--ez-orange-300)'],
	['orange-400', 'var(--ez-orange-400)'],
	['orange-500 · brand', 'var(--ez-orange-500)'],
	['orange-600', 'var(--ez-orange-600)'],
	['orange-700', 'var(--ez-orange-700)'],
	['orange-900', 'var(--ez-orange-900)'],
	['orange-950', 'var(--ez-orange-950)'],
] as const

const semanticColors = [
	['Background', 'bg-background', 'var(--background)'],
	['Surface', 'bg-surface', 'var(--surface)'],
	['Foreground', 'bg-foreground', 'var(--foreground)'],
	['Muted', 'bg-muted', 'var(--muted)'],
	['Border', 'bg-border', 'var(--border)'],
	['Primary', 'bg-primary', 'var(--primary)'],
	['Primary subtle', 'bg-primary-subtle', 'var(--primary-subtle)'],
	['Destructive', 'bg-destructive', 'var(--destructive)'],
] as const

const typeSamples = [
	['Display', 'type-display', 'A system with room to grow'],
	['Title', 'type-title', 'Clear hierarchy, calm rhythm'],
	['Heading', 'type-heading', 'Useful detail, easy to scan'],
	['Subheading', 'type-subheading', 'A smaller point of focus'],
	['Lead', 'type-lead', 'Body copy has comfortable measure and generous line height.'],
	['Body', 'type-body', 'The shared foundation keeps components predictable across products.'],
	['Small', 'type-small', 'Supporting text remains readable and quiet.'],
	['Code', 'type-code', 'const theme = "ez-kit"'],
] as const

const spacingSteps = [1, 2, 3, 4, 6, 8, 10, 14] as const
const semanticSpacing = [
	['gutter', 'var(--spacing-gutter)'],
	['section', 'var(--spacing-section)'],
	['block', 'var(--spacing-block)'],
	['panel', 'var(--spacing-panel)'],
] as const
const sectionLinks = [
	['Color', 'color'],
	['Typography', 'type'],
	['Geometry', 'geometry'],
	['Components', 'components'],
	['Site kit', 'patterns'],
] as const

function subscribeToNothing() {
	return () => undefined
}
const radii = [
	['sm', 'rounded-sm'],
	['md', 'rounded-md'],
	['lg', 'rounded-lg'],
	['xl', 'rounded-xl'],
	['2xl', 'rounded-2xl'],
	['3xl', 'rounded-3xl'],
	['4xl', 'rounded-4xl'],
] as const

export function DesignSystem() {
	const { resolvedTheme, setTheme } = useTheme()
	const mounted = useSyncExternalStore(
		subscribeToNothing,
		() => true,
		() => false,
	)
	const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable')

	return (
		<main className='pb-20'>
			<Section className='py-block'>
				<div className='flex flex-wrap items-end justify-between gap-6'>
					<div className='max-w-3xl'>
						<PageHeader title='Design system'>
							<nav
								aria-label='Design system sections'
								className='flex flex-wrap gap-x-4 gap-y-2'
							>
								{sectionLinks.map(([label, id]) => (
									<a
										key={id}
										href={`#${id}`}
										className='rounded-sm font-medium text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link'
									>
										{label}
									</a>
								))}
							</nav>
						</PageHeader>
						<p className='mt-5 max-w-2xl type-lead text-muted-foreground'>
							Reference values and interface patterns used across the ez-kit website.
						</p>
					</div>
					<div className='flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3'>
						<span className='text-sm font-medium'>Dark theme</span>
						<Switch
							checked={mounted && resolvedTheme === 'dark'}
							aria-label='Toggle dark theme'
							disabled={!mounted}
							onCheckedChange={(checked) => {
								setTheme(checked ? 'dark' : 'light')
							}}
						></Switch>
					</div>
				</div>
			</Section>

			<Section
				id='color'
				variant='muted'
				className='scroll-mt-24'
			>
				<SectionHeader
					eyebrow='01 / Foundations'
					title='Color'
					description='Brand colors and semantic roles used throughout the interface. Semantic roles change with the active theme.'
				/>
				<div className='mt-block grid gap-8'>
					<div>
						<h3 className='mb-4 text-sm font-semibold'>Brand palette</h3>
						<div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'>
							{brandColors.map(([name, value]) => (
								<div
									key={name}
									className='overflow-hidden rounded-xl border border-border bg-surface'
								>
									<div
										className='h-16'
										style={{ backgroundColor: value }}
									/>
									<div className='px-3 py-2'>
										<p className='text-xs font-semibold'>{name}</p>
										<p className='mt-0.5 font-mono text-caption text-muted-foreground'>{value}</p>
									</div>
								</div>
							))}
						</div>
					</div>
					<div>
						<h3 className='mb-4 text-sm font-semibold'>Semantic roles</h3>
						<div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
							{semanticColors.map(([name, colorClass, token]) => (
								<div
									key={name}
									className='flex items-center gap-3 rounded-xl border border-border bg-surface p-3'
								>
									<span className={`size-9 shrink-0 rounded-lg border border-border ${colorClass}`} />
									<div className='min-w-0'>
										<p className='text-xs font-semibold'>{name}</p>
										<p className='break-all font-mono text-micro leading-4 text-muted-foreground'>{token}</p>
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
			</Section>

			<Section
				id='type'
				className='scroll-mt-24'
			>
				<SectionHeader
					eyebrow='02 / Type'
					title='Typography'
					description='The display and heading families share a compact rhythm. Body styles stay open and readable.'
				/>
				<div className='mt-block divide-y divide-border rounded-2xl border border-border bg-surface px-5 sm:px-8'>
					<div className='grid gap-2 border-b border-border py-5 sm:grid-cols-[8rem_1fr] sm:items-baseline sm:gap-6'>
						<div>
							<span className='block font-medium text-foreground'>Eyebrow</span>
							<code className='mt-1 block font-mono text-xs text-muted-foreground'>type-eyebrow</code>
						</div>
						<p className='type-eyebrow text-link'>A small label for context</p>
					</div>
					{typeSamples.map(([name, utility, sample]) => (
						<div
							key={name}
							className='grid gap-2 py-5 sm:grid-cols-[8rem_1fr] sm:items-baseline sm:gap-6'
						>
							<div>
								<span className='block font-medium text-foreground'>{name}</span>
								<code className='mt-1 block font-mono text-xs text-muted-foreground'>{utility}</code>
							</div>
							<p className={utility}>{sample}</p>
						</div>
					))}
				</div>
			</Section>

			<Section
				id='geometry'
				variant='surface'
				className='scroll-mt-24'
			>
				<SectionHeader
					eyebrow='03 / Tokens'
					title='Geometry'
					description='A 4px base step scales from compact controls to spacious page sections.'
				/>
				<div className='mt-block grid gap-8 lg:grid-cols-2'>
					<Surface className='p-panel'>
						<h3 className='mb-5 text-sm font-semibold'>
							Spacing scale <span className='font-normal text-muted-foreground'>· base 4px</span>
						</h3>
						<div className='grid gap-3'>
							{spacingSteps.map((step) => (
								<div
									key={step}
									className='flex items-center gap-3'
								>
									<span className='w-8 font-mono text-xs text-muted-foreground'>{step * 4}</span>
									<span
										className='h-2 rounded-full bg-primary'
										style={{ width: `calc(var(--spacing) * ${String(step)})` }}
									/>
									<span className='font-mono text-xs text-muted-foreground'>{`spacing-${String(step)}`}</span>
								</div>
							))}
						</div>
						<h3 className='mb-3 mt-8 text-sm font-semibold'>Semantic spacing</h3>
						<div className='grid gap-3 sm:grid-cols-2'>
							{semanticSpacing.map(([name, value]) => (
								<div
									key={name}
									className='rounded-lg bg-muted p-3'
								>
									<p className='font-mono text-xs text-muted-foreground'>spacing-{name}</p>
									<div
										className='mt-2 h-2 max-w-full rounded-full bg-primary'
										style={{ width: value }}
									/>
								</div>
							))}
						</div>
					</Surface>
					<Surface className='p-panel'>
						<h3 className='mb-5 text-sm font-semibold'>Radius scale</h3>
						<div className='grid grid-cols-4 gap-3 sm:grid-cols-7'>
							{radii.map(([name, radiusClass]) => (
								<div
									key={name}
									className='text-center'
								>
									<div className={`mx-auto size-11 border border-border bg-primary-subtle ${radiusClass}`} />
									<p className='mt-2 font-mono text-micro text-muted-foreground'>{name}</p>
								</div>
							))}
						</div>
						<h3 className='mb-3 mt-8 text-sm font-semibold'>Elevation</h3>
						<div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
							{(['shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl', 'shadow-2xl', 'shadow-glow'] as const).map(
								(shadow) => (
									<div
										key={shadow}
										className={`rounded-xl border border-border bg-surface p-3 text-center text-xs ${shadow}`}
									>
										{shadow}
									</div>
								),
							)}
						</div>
					</Surface>
				</div>
			</Section>

			<Section
				id='components'
				className='scroll-mt-24'
			>
				<SectionHeader
					eyebrow='04 / Controls'
					title='Components'
					description='Controls use the same semantic tokens for their default, hover, keyboard focus, and disabled states.'
				/>
				<div className='mt-block grid gap-6 lg:grid-cols-2'>
					<PreviewPanel
						title='Buttons'
						description='Move focus with Tab to inspect the visible focus ring.'
					>
						<div className='flex flex-wrap gap-3 p-panel'>
							<Button>Primary</Button>
							<Button variant='outline'>Outline</Button>
							<Button variant='secondary'>Secondary</Button>
							<Button variant='ghost'>Ghost</Button>
							<Button variant='destructive'>Destructive</Button>
							<Button disabled>Disabled</Button>
						</div>
					</PreviewPanel>
					<PreviewPanel
						title='Form control'
						description='Focus and disabled treatment follows the same ring and contrast rules.'
					>
						<div className='grid gap-4 p-panel sm:grid-cols-2'>
							<label
								htmlFor='design-system-project-name'
								className='grid gap-2 text-sm font-medium'
							>
								Project name
								<Input
									id='design-system-project-name'
									placeholder='A clear name'
								/>
							</label>
							<label
								htmlFor='design-system-unavailable'
								className='grid gap-2 text-sm font-medium'
							>
								Unavailable
								<Input
									id='design-system-unavailable'
									disabled
									value='Read only'
									readOnly
								/>
							</label>
							<div className='flex items-center gap-2'>
								<Badge>Stable</Badge>
								<Badge variant='outline'>Preview</Badge>
								<Badge variant='destructive'>Error</Badge>
							</div>
						</div>
					</PreviewPanel>
				</div>
			</Section>

			<Section
				id='patterns'
				variant='muted'
				className='scroll-mt-24'
			>
				<SectionHeader
					eyebrow='05 / Compositions'
					title='Site kit'
					description='Shared shells keep page sections, preview surfaces, cards, and interactive controls aligned.'
				/>
				<div className='mt-block grid gap-6 lg:grid-cols-[1.2fr_0.8fr]'>
					<PreviewPanel
						title='Preview surface'
						description='A real working density control'
						controls={
							<SegmentedControl
								label='Preview density'
								options={[
									{ value: 'comfortable', label: 'Comfortable' },
									{ value: 'compact', label: 'Compact' },
								]}
								value={density}
								onChange={setDensity}
							/>
						}
					>
						<div
							className={`grid p-panel ${density === 'compact' ? 'grid-cols-1 gap-2 sm:grid-cols-3' : 'grid-cols-1 gap-3 sm:grid-cols-2'}`}
						>
							<FeatureCard
								number='01'
								title='Shared foundation'
								description='Tokens keep the interface consistent.'
							/>
							<FeatureCard
								number='02'
								title='Composable pieces'
								description='Each section is useful on its own.'
							/>
							<FeatureCard
								number='03'
								title='Responsive layout'
								description='Layouts adapt without losing hierarchy.'
							/>
						</div>
					</PreviewPanel>
					<PreviewPanel
						title='Token usage'
						description='Prefer semantic roles in components.'
					>
						<CodeBlock
							label='Semantic token example'
							className='p-panel'
							code={`<button className="bg-primary text-primary-foreground">\n  Save changes\n</button>\n\n<div className="border-border bg-surface text-foreground">\n  Content\n</div>`}
						/>
					</PreviewPanel>
				</div>
				<div className='mt-6 grid gap-6 sm:grid-cols-2'>
					<PackageCard
						tag='SITE KIT'
						number='01'
						name='Reusable sections'
						description='Page shells, section headers, cards, and preview panels share the same token foundation.'
						art={
							<div className='grid grid-cols-3 gap-2 rounded-xl bg-muted p-3'>
								<span className='h-8 rounded-md bg-primary' />
								<span className='h-8 rounded-md border border-border bg-surface' />
								<span className='h-8 rounded-md bg-primary-subtle' />
							</div>
						}
						links={[{ label: 'Browse the docs', href: '/docs' }]}
					/>
					<Surface className='flex flex-col justify-between p-panel'>
						<div>
							<p className='type-eyebrow text-link'>State example</p>
							<h3 className='mt-3 type-subheading'>Statuses stay legible</h3>
							<p className='mt-2 type-small text-muted-foreground'>
								The feature status component provides consistent labels and color treatment.
							</p>
						</div>
						<div className='mt-6 flex flex-wrap gap-2'>
							<StatusBadge status={FeatureStatus.Done} />
							<StatusBadge status={FeatureStatus.InProgress} />
							<StatusBadge status={FeatureStatus.Planned} />
						</div>
					</Surface>
				</div>
			</Section>
		</main>
	)
}
