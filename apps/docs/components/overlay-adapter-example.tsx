import path from 'node:path'

import { collectExampleFiles } from '@/components/example-files'
import { ExampleFrame } from '@/components/example-frame'
import { ExamplePreview } from '@/components/example-preview'

export type OverlayAdapterExampleProps =
	| {
			kit: 'heroui'
			example: 'modal' | 'alert-dialog' | 'drawer' | 'component-props' | 'session-update' | 'imported-overlay'
	  }
	| { kit: 'shadcn'; example: 'dialog' | 'alert-dialog' | 'sheet' | 'drawer' | 'baseui' | 'react-aria' }

const EXAMPLES_ROOT = path.join(process.cwd(), 'shared/examples')

export async function OverlayAdapterExample({ kit, example }: OverlayAdapterExampleProps) {
	const files = await collectExampleFiles(
		path.join(EXAMPLES_ROOT, 'overlay-react', kit, `${example}.tsx`),
		EXAMPLES_ROOT,
	)

	if (kit === 'shadcn') {
		const base = example === 'baseui' || example === 'react-aria' ? example : 'radix'
		const installedPath = base === 'radix' ? 'overlay' : `${base}/overlay`
		for (const file of files) {
			file.source = file.source
				.replace(`@/shadcn/overlay-react/${base}/overlay`, `@/components/overlay-react/${installedPath}`)
				.replace(`@/components/ui/${base}/button`, '@/components/ui/button')
		}
	}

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
