import { OverlayExample } from '@/shared/examples/overlay-react/overlay-example'

import { ExampleAlert, ExampleDrawer, ExampleModal, ExampleSheet } from './dialog'

export default function OverlayExamplePage() {
	return (
		<OverlayExample
			Modal={ExampleModal}
			Sheet={ExampleSheet}
			Alert={ExampleAlert}
			Drawer={ExampleDrawer}
		/>
	)
}
