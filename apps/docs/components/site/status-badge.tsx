import { Badge } from '@/components/ui/badge'

import { FeatureStatus } from '../feature-matrix.data'

const STATUS_LABEL: Record<FeatureStatus, string> = {
	[FeatureStatus.Done]: 'Done',
	[FeatureStatus.InProgress]: 'In progress',
	[FeatureStatus.Planned]: 'Planned',
}

const STATUS_CLASS: Record<FeatureStatus, string> = {
	[FeatureStatus.Done]: 'bg-status-success text-status-success-foreground',
	[FeatureStatus.InProgress]: 'bg-status-warning text-status-warning-foreground',
	[FeatureStatus.Planned]: 'bg-muted text-muted-foreground',
}

export function StatusBadge({ status }: { status: FeatureStatus }) {
	return (
		<Badge
			data-status={status}
			className={STATUS_CLASS[status]}
		>
			{STATUS_LABEL[status]}
		</Badge>
	)
}
