import { Skeleton } from '@grid-shadcn/components/ui/skeleton'
import { TableCell, TableRow } from '@grid-shadcn/components/ui/table'

import type { LoadingRowProps } from '@ez-kit/data-grid-react'

/**
 * One skeleton row of the loading body.
 *
 * It is a row of the table but not a row of the data, so it carries `data-slot="tr"` — as every
 * row in the body does — and no `data-row-id`, which keeps it out of any `[data-row-id]` count.
 * `data-loading-row` marks it for what it is. In column virtualization each skeleton uses its
 * supplied track so it lands at the same position as a data cell.
 */
export function LoadingRow({ cells, columnCount }: LoadingRowProps) {
	const tracks = cells ?? Array.from({ length: columnCount }, (_, index) => ({ id: index, props: {} }))
	return (
		<TableRow
			data-slot='tr'
			data-loading-row='true'
		>
			{tracks.map(({ id, props }) => (
				<TableCell
					key={id}
					data-slot='td'
					{...props}
				>
					<Skeleton className='h-4 w-full' />
				</TableCell>
			))}
		</TableRow>
	)
}
