import Link from 'next/link'

import { Container } from '@/components/site/container'

export function SiteFooter() {
	return (
		<footer className='px-gutter text-sm text-muted-foreground'>
			<Container>
				<nav
					aria-label='Site footer'
					className='flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-5 pb-8'
				>
					<Link
						href='/releases'
						className='hover:text-foreground'
					>
						Release history
					</Link>
					<a
						href='https://github.com/ez-kit/ez-kit'
						className='hover:text-foreground'
					>
						GitHub
					</a>
				</nav>
			</Container>
		</footer>
	)
}
