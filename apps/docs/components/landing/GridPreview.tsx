'use client'

import { useState } from 'react'

import { ExampleFrame } from '@/components/example-frame'
import { CodeBlock } from '@/components/site/code-block'
import { PreviewPanel } from '@/components/site/preview-panel'
import { SegmentedControl } from '@/components/site/segmented-control'

const GRID_CODE = `const columns = createColumns<Quote>([
  { accessorKey: 'symbol', header: 'Asset', width: 150,
    cell: { component: SymbolCell } },
  { accessorKey: 'price', header: 'Price',
    cell: { type: 'number', config: { decimals: 2 } },
    flashing: { status: (previous, next) =>
      next > previous ? 'success' : 'error' } },
  { accessorKey: 'change', header: 'Change', cell: { component: ChangeCell } },
  { accessorKey: 'volume', header: 'Volume', cell: { type: 'number' } },
  { accessorKey: 'trend', header: 'Trend', cell: { component: TrendCell },
    flashing: false, filtering: false, sorting: false },
])

<DataGrid
  data={quotes} columns={columns} getRowId={(quote) => quote.id}
  sorting filtering selection flashing
/>`

type Kit = 'shadcn' | 'heroui'

export function GridPreview() {
	const [kit, setKit] = useState<Kit>('shadcn')

	return (
		<PreviewPanel
			title='Market watch · Data Grid'
			description='One grid, two UI kits'
			controls={
				<SegmentedControl
					label='Choose a UI kit'
					options={[
						{ value: 'shadcn', label: 'shadcn/ui' },
						{ value: 'heroui', label: 'HeroUI' },
					]}
					value={kit}
					onChange={setKit}
				/>
			}
			data-reveal='scroll'
		>
			<div className='bg-background p-2 sm:p-4'>
				<ExampleFrame
					key={kit}
					kit={kit}
					slug='landing-grid'
					surface='landing'
				/>
			</div>
			<details
				open
				className='border-t border-border bg-muted text-foreground'
			>
				<summary className='cursor-pointer px-panel py-3 text-xs font-medium text-muted-foreground'>
					View grid configuration · data simulation and cell renderers omitted
				</summary>
				<CodeBlock
					code={GRID_CODE}
					label='Data grid configuration code'
					className='px-panel pb-panel'
				/>
			</details>
		</PreviewPanel>
	)
}
