import type { ReactNode } from 'react'

export function ExampleShell({ children }: { children: ReactNode }) {
	return <div className='not-prose flex flex-col gap-2 rounded-2xl bg-muted p-2'>{children}</div>
}

export function ExampleCard({ view, source }: { view: ReactNode; source: ReactNode }) {
	return (
		<div className='flex min-w-0 flex-col'>
			<div className='overflow-hidden rounded-xl bg-surface p-2'>{view}</div>
			{source}
		</div>
	)
}
