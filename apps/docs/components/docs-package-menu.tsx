'use client'

import { isLinkItemActive } from 'fumadocs-ui/layouts/shared'
import { usePathname, useRouter } from 'next/navigation'

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { packageLinks } from '@/lib/layout.shared'

export function DocsPackageMenu({ compact = false }: { compact?: boolean }) {
	const pathname = usePathname()
	const router = useRouter()
	const current = packageLinks.find((link) => isLinkItemActive(link, pathname))

	return (
		<Select
			value={current?.url ?? ''}
			onValueChange={(value) => {
				const selected = packageLinks.find((link) => link.url === value)
				if (selected) router.push(selected.url)
			}}
		>
			<SelectTrigger
				aria-label='Documentation package'
				size={compact ? 'sm' : 'default'}
				className={compact ? 'rounded-md bg-transparent px-1.5 font-medium hover:bg-foreground/5 xl:hidden' : 'w-full'}
			>
				<SelectValue placeholder={compact ? 'Packages' : 'Choose a package'} />
			</SelectTrigger>
			<SelectContent
				position='popper'
				align='start'
				className={compact ? 'min-w-40' : 'w-(--radix-select-trigger-width)'}
			>
				<SelectGroup>
					{packageLinks.map((link) => (
						<SelectItem
							key={link.url}
							value={link.url}
						>
							{link.text}
						</SelectItem>
					))}
				</SelectGroup>
			</SelectContent>
		</Select>
	)
}
