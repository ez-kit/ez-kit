import { FEATURE_MATRIX } from './feature-matrix.data'
import { StatusBadge } from './site/status-badge'

import type { FeatureRow } from './feature-matrix.data'

const DOC_BASE = '/docs/data-grid'

function groupByCategory(rows: readonly FeatureRow[]): Map<string, FeatureRow[]> {
	const groups = new Map<string, FeatureRow[]>()
	for (const row of rows) {
		const existing = groups.get(row.category)
		if (existing) {
			existing.push(row)
		} else {
			groups.set(row.category, [row])
		}
	}
	return groups
}

export function FeatureMatrix() {
	const groups = groupByCategory(FEATURE_MATRIX)

	return (
		<div className='not-prose w-full overflow-x-auto rounded-lg border border-border'>
			<table className='w-full border-collapse text-sm'>
				<thead>
					<tr className='border-b border-border bg-muted'>
						<th className='px-4 py-3 text-left font-semibold text-foreground'>Feature</th>
						<th className='px-4 py-3 text-left font-semibold text-foreground'>Status</th>
						<th className='px-4 py-3 text-left font-semibold text-foreground'>Documentation</th>
					</tr>
				</thead>
				<tbody>
					{Array.from(groups.entries()).map(([category, rows]) => (
						<CategoryGroup
							key={category}
							category={category}
							rows={rows}
						/>
					))}
				</tbody>
			</table>
		</div>
	)
}

type CategoryGroupProps = {
	category: string
	rows: FeatureRow[]
}

function CategoryGroup({ category, rows }: CategoryGroupProps) {
	return (
		<>
			<tr className='border-b border-border bg-muted/70'>
				<td
					colSpan={3}
					className='px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground'
				>
					{category}
				</td>
			</tr>
			{rows.map((row) => (
				<FeatureRowItem
					key={row.feature}
					row={row}
				/>
			))}
		</>
	)
}

type FeatureRowItemProps = {
	row: FeatureRow
}

function FeatureRowItem({ row }: FeatureRowItemProps) {
	return (
		<tr className='border-b border-border last:border-0 hover:bg-muted/50'>
			<td className='px-4 py-3'>
				<span className='font-medium text-foreground'>{row.feature}</span>
				<p className='mt-0.5 text-xs text-muted-foreground'>{row.description}</p>
			</td>
			<td className='px-4 py-3'>
				<StatusBadge status={row.status} />
			</td>
			<td className='px-4 py-3'>
				<DocCell doc={row.doc} />
			</td>
		</tr>
	)
}

type DocCellProps = {
	doc: string | undefined
}

function DocCell({ doc }: DocCellProps) {
	if (doc === undefined) {
		return <span className='text-xs text-muted-foreground'>Coming soon</span>
	}

	return (
		<a
			href={`${DOC_BASE}/${doc}`}
			className='text-xs font-medium text-link underline underline-offset-2 hover:text-foreground'
		>
			{doc}
		</a>
	)
}
