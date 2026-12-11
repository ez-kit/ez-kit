import { notFound } from 'next/navigation'

import { OverlayExampleRenderer } from '@/components/overlay-example-renderer'

const examples = ['modal', 'alert-dialog', 'drawer', 'component-props', 'session-update', 'imported-overlay'] as const

export function generateStaticParams() {
	return examples.map((example) => ({ example }))
}

export default async function OverlayAdapterExamplePage({ params }: PageProps<'/examples/heroui/overlay/[example]'>) {
	const { example } = await params
	const entry = examples.find((name) => name === example)
	if (!entry) notFound()

	return (
		<OverlayExampleRenderer
			kit='heroui'
			example={entry}
		/>
	)
}
