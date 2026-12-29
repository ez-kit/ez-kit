import type { BatchInternals } from './batch'
import type { AnyTable } from '../../feature-state'

/** Only CRUD features can dispatch staged writes. The typed table exposes read-only guards. */
export function batchInternalsOf(table: AnyTable): BatchInternals | undefined {
	return (table as AnyTable & { _batch?: BatchInternals })._batch
}
