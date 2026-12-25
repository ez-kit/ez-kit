import { createColumns } from '@ez-kit/data-grid-core'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { TEST_FEATURES } from '../test-utils'
import { useDataGrid } from '../use-data-grid'

import type { GridFeatures } from '../types'
import type { TableState } from '@ez-kit/data-grid-core'

type User = { id: number; name: string }

const DATA: User[] = [
	{ id: 1, name: 'Ada' },
	{ id: 2, name: 'Grace' },
]
const COLUMNS = createColumns<User>([{ accessorKey: 'name' }])
const QUERY_CHANGES = ['sorting', 'column filters', 'global filter'] as const

describe('useDataGrid pagination.autoResetPageIndex', () => {
	it.each(QUERY_CHANGES)(
		'resets pageIndex to zero atomically on applied %s changes under manual pagination',
		(axis) => {
			const onStateChange = vi.fn()
			const { result } = renderHook(() =>
				useDataGrid({
					features: TEST_FEATURES,
					data: DATA,
					columns: COLUMNS,
					pagination: { manual: true },
					sorting: true,
					filtering: true,
					globalFiltering: true,
					initialState: { pagination: { pageIndex: 2, pageSize: 10 } },
					onStateChange,
				}),
			)

			act(() => {
				if (axis === 'sorting') result.current.setSorting([{ id: 'name', desc: true }])
				if (axis === 'column filters') result.current.setColumnFilters([{ id: 'name', value: 'Ada' }])
				if (axis === 'global filter') result.current.setGlobalFilter('Ada')
			})

			expect(result.current.store.state.pagination.pageIndex).toBe(0)
			expect(onStateChange).toHaveBeenCalledTimes(1)
			expect(onStateChange).toHaveBeenCalledWith(
				expect.objectContaining({ pagination: { pageIndex: 0, pageSize: 10 } }),
			)
		},
	)

	it('publishes the reset in the single controlled state callback', () => {
		const onStateChange = vi.fn()
		const state: Partial<TableState<GridFeatures>> = { pagination: { pageIndex: 2, pageSize: 10 } }
		const { result } = renderHook(() =>
			useDataGrid({
				features: TEST_FEATURES,
				data: DATA,
				columns: COLUMNS,
				pagination: { manual: true },
				sorting: true,
				state,
				onStateChange,
			}),
		)

		act(() => {
			result.current.setSorting([{ id: 'name', desc: true }])
		})

		expect(onStateChange).toHaveBeenCalledTimes(1)
		expect(onStateChange).toHaveBeenCalledWith(
			expect.objectContaining({
				sorting: [{ id: 'name', desc: true }],
				pagination: { pageIndex: 0, pageSize: 10 },
			}),
		)
	})

	it('does not reset when explicitly disabled', () => {
		const { result } = renderHook(() =>
			useDataGrid({
				features: TEST_FEATURES,
				data: DATA,
				columns: COLUMNS,
				pagination: { manual: true, autoResetPageIndex: false },
				sorting: true,
				initialState: { pagination: { pageIndex: 2, pageSize: 10 } },
			}),
		)

		act(() => {
			result.current.setSorting([{ id: 'name', desc: true }])
		})

		expect(result.current.store.state.pagination.pageIndex).toBe(2)
	})

	it('preserves the controlled page when restoring criteria and replacing rows', () => {
		const hydratedState: Partial<TableState<GridFeatures>> = {
			pagination: { pageIndex: 2, pageSize: 10 },
			sorting: [{ id: 'name', desc: false }],
		}
		const { result, rerender } = renderHook(
			({ data, state }: { data: User[]; state: Partial<TableState<GridFeatures>> }) =>
				useDataGrid({
					features: TEST_FEATURES,
					data,
					columns: COLUMNS,
					pagination: { manual: true },
					sorting: true,
					filtering: true,
					globalFiltering: true,
					state,
				}),
			{ initialProps: { data: DATA, state: hydratedState } },
		)

		// Replacing externally owned state and data must preserve its hydrated page selection.
		const nextState: Partial<TableState<GridFeatures>> = {
			pagination: { pageIndex: 4, pageSize: 10 },
			sorting: [{ id: 'name', desc: true }],
		}
		rerender({ data: [{ id: 3, name: 'Katherine' }], state: nextState })
		expect(result.current.store.state.pagination.pageIndex).toBe(4)
	})

	it.each([true, false])('waits for draft Apply with autoResetPageIndex=%s', (autoResetPageIndex) => {
		const { result } = renderHook(() =>
			useDataGrid({
				features: TEST_FEATURES,
				data: DATA,
				columns: COLUMNS,
				pagination: { manual: true, autoResetPageIndex },
				sorting: { manual: true },
				draft: true,
			}),
		)
		act(() => {
			result.current.setPageIndex(4)
			result.current.setSorting([{ id: 'name', desc: true }])
		})
		expect(result.current.store.state.pagination.pageIndex).toBe(4)
		act(() => {
			result.current.draft.apply()
		})
		expect(result.current.store.state.pagination.pageIndex).toBe(autoResetPageIndex ? 0 : 4)
	})
})
