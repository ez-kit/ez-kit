'use client'

import dynamic from 'next/dynamic'

import type { OverlayAdapterExampleProps } from '@/components/overlay-adapter-example'

const heroui = {
	modal: dynamic(() => import('@/shared/examples/overlay-react/heroui/modal'), { ssr: false }),
	'alert-dialog': dynamic(() => import('@/shared/examples/overlay-react/heroui/alert-dialog'), { ssr: false }),
	drawer: dynamic(() => import('@/shared/examples/overlay-react/heroui/drawer'), { ssr: false }),
	'component-props': dynamic(() => import('@/shared/examples/overlay-react/heroui/component-props'), { ssr: false }),
	'session-update': dynamic(() => import('@/shared/examples/overlay-react/heroui/session-update'), { ssr: false }),
	'imported-overlay': dynamic(() => import('@/shared/examples/overlay-react/heroui/imported-overlay'), { ssr: false }),
}

const shadcn = {
	baseui: dynamic(() => import('@/shared/examples/overlay-react/shadcn/baseui'), { ssr: false }),
	'react-aria': dynamic(() => import('@/shared/examples/overlay-react/shadcn/react-aria'), { ssr: false }),
	dialog: dynamic(() => import('@/shared/examples/overlay-react/shadcn/dialog'), { ssr: false }),
	'alert-dialog': dynamic(() => import('@/shared/examples/overlay-react/shadcn/alert-dialog'), { ssr: false }),
	sheet: dynamic(() => import('@/shared/examples/overlay-react/shadcn/sheet'), { ssr: false }),
	drawer: dynamic(() => import('@/shared/examples/overlay-react/shadcn/drawer'), { ssr: false }),
}

export function OverlayExampleRenderer(props: OverlayAdapterExampleProps) {
	const Example = props.kit === 'heroui' ? heroui[props.example] : shadcn[props.example]

	return (
		<div className='grid min-h-80 place-content-center text-center'>
			<Example />
		</div>
	)
}
