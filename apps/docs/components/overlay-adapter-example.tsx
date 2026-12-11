import path from 'node:path'

import { collectExampleFiles } from '@/components/example-files'
import { ExampleFrame } from '@/components/example-frame'
import { ExamplePreview } from '@/components/example-preview'

export type OverlayAdapterExampleProps =
	| {
			kit: 'heroui'
			example: 'modal' | 'alert-dialog' | 'drawer' | 'component-props' | 'session-update' | 'imported-overlay'
	  }
	| { kit: 'shadcn'; example: 'dialog' | 'alert-dialog' | 'sheet' | 'drawer' }

const EXAMPLES_ROOT = path.join(process.cwd(), 'shared/examples')

export async function OverlayAdapterExample({ kit, example }: OverlayAdapterExampleProps) {
	const files = await collectExampleFiles(
		path.join(EXAMPLES_ROOT, 'overlay-react', kit, `${example}.tsx`),
		EXAMPLES_ROOT,
	)

	return (
		<ExamplePreview
			view={
				<ExampleFrame
					kit={kit}
					slug={`overlay/${example}`}
				/>
			}
			files={files}
		/>
	)
}
