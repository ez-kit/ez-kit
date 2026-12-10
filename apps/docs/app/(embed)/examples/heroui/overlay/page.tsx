import { OverlayExample } from '@/shared/examples/overlay-react/overlay-example'

import { ExampleModal, ExampleSheet } from './modal'

export default function OverlayExamplePage() {
	return (
		<OverlayExample
			Modal={ExampleModal}
			Sheet={ExampleSheet}
		/>
	)
}
