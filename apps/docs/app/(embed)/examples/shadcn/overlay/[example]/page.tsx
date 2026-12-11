import { notFound } from 'next/navigation'

import { OverlayExampleRenderer } from '@/components/overlay-example-renderer'

const examples = ['dialog', 'alert-dialog', 'sheet', 'drawer', 'baseui', 'react-aria'] as const

export function generateStaticParams() {
	return examples.map((example) => ({ example }))
}

export default async function OverlayAdapterExamplePage({ params }: PageProps<'/examples/shadcn/overlay/[example]'>) {
	const { example } = await params
	const entry = examples.find((name) => name === example)
	if (!entry) notFound()

	return (
		<OverlayExampleRenderer
			kit='shadcn'
			example={entry}
		/>
	)
}
