import { createColumns } from '@ez-kit/data-grid-core'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { DataGrid } from '../../data-grid'

type Row = { id: number; name: string }

const ROWS: Row[] = Array.from({ length: 12 }, (_, index) => ({ id: index + 1, name: `Row ${String(index + 1)}` }))
const COLUMNS = createColumns<Row>([{ accessorKey: 'name', header: 'Name' }])

/**
 * The ARIA state the shared layer writes, asserted **through React Aria**.
 *
 * `@ez-kit/data-grid-react` puts `aria-sort`, `aria-selected`, `aria-expanded` and `aria-rowcount` on its own
 * elements and its own tests cover that. They do not reach the DOM in this kit: React Aria filters
 * its DOM props and keeps only `aria-label` / `aria-labelledby` / `aria-describedby` /
 * `aria-details` of the aria family, so the kit re-applies them — see `aria-state.ts`. This file
 * is what says the re-application actually lands, and it is a kit test rather than a shared one
 * because the defect it guards is entirely React Aria's prop handling.
 *
 * Every case awaits: the mirror is a `MutationObserver`, because React Aria renders its collection
 * after the table's own layout effect and a row re-renders without the table doing so. Observer
 * callbacks are microtasks, so the attribute lands a tick after the render — which is why the
 * browser spec's auto-retrying assertions see it and a synchronous read would not.
 */
function renderGrid(config: Record<string, unknown> = {}) {
	return render(
		<DataGrid
			data={ROWS}
			columns={COLUMNS}
			{...config}
		/>,
	)
}

describe('ARIA state survives React Aria', () => {
	it('puts aria-sort on the column header', async () => {
		const { container } = renderGrid({ sorting: true, initialState: { sorting: [{ id: 'name', desc: false }] } })

		await waitFor(() => {
			expect(container.querySelector('[data-column-id="name"]')?.getAttribute('aria-sort')).toBe('ascending')
		})
	})

	it('puts aria-selected on the row, and follows the selection', async () => {
		const { container } = renderGrid({ selection: true, initialState: { rowSelection: { '1': true } } })

		await waitFor(() => {
			const rows = [...container.querySelectorAll('[data-slot="tbody"] [data-slot="tr"]')]
			expect(rows[0]?.getAttribute('aria-selected')).toBe('true')
			expect(rows[1]?.getAttribute('aria-selected')).toBe('false')
		})
	})

	it('puts aria-expanded on a row that expands', async () => {
		const { container } = renderGrid({
			expanding: { component: () => <div>detail</div> },
			initialState: { expanded: { '1': true } },
		})

		await waitFor(() => {
			const rowById = (id: string) => container.querySelector(`[data-slot="tbody"] [data-row-id="${id}"]`)
			expect(rowById('1')?.getAttribute('aria-expanded')).toBe('true')
			expect(rowById('2')?.getAttribute('aria-expanded')).toBe('false')
		})
	})

	it('puts aria-rowcount on the table when the page is not the whole set', async () => {
		const { container } = renderGrid({ pagination: { pageSize: 5 } })

		await waitFor(() => {
			// 12 rows plus the header row ARIA counts.
			expect(container.querySelector('[data-slot="table"]')?.getAttribute('aria-rowcount')).toBe('13')
		})
	})

	// The prebuilt grid binds the all-in feature set, `paginatedRowModel` included, and this grid
	// never mentions `pagination`: every row is shown and none of them needs an index or a count.
	it('shows every row of an unpaged grid and puts no aria-rowcount on it', async () => {
		const { container } = renderGrid()

		await waitFor(() => {
			expect(container.querySelectorAll('[data-slot="tbody"] [data-slot="tr"]')).toHaveLength(12)
		})
		expect(container.querySelector('[data-slot="table"]')?.hasAttribute('aria-rowcount')).toBe(false)
	})

	it('retains the empty-state row when every data column is hidden', async () => {
		const { container } = renderGrid({
			data: [],
			initialState: { columnVisibility: { name: false } },
			virtualization: { column: true },
		})
		await waitFor(() => {
			expect(container.querySelector('[data-slot="empty-state-cell"]')?.textContent).toContain('No data')
		})
		expect(container.querySelectorAll('[data-slot="th"]')).toHaveLength(0)
	})

	it('retains a loading announcement when there are no columns to register', async () => {
		const { container } = renderGrid({
			data: [],
			state: { columnVisibility: { name: false }, loading: { isPending: true } },
			virtualization: { column: true },
		})
		await waitFor(() => {
			expect(container.querySelector('[data-loading-row="true"]')?.textContent).toContain('Loading')
		})
		expect(container.querySelectorAll('[data-slot="th"]')).toHaveLength(0)
	})

	it('names rows when a system column is the only mounted column', async () => {
		const { container } = renderGrid({
			selection: true,
			initialState: { columnVisibility: { name: false } },
			virtualization: { column: true },
		})
		await waitFor(() => {
			const header = container.querySelector('[data-row-id="1"] [role="rowheader"]')
			expect(header?.textContent).toContain('1')
		})
	})

	it('retains the logical index when the collection writes its local position again', async () => {
		const { container } = renderGrid({ virtualization: { column: true } })
		const header = await waitFor(() => {
			const element = container.querySelector('[data-slot="th"][data-column-id="name"]')
			expect(element?.getAttribute('aria-colindex')).toBe('1')
			if (!element) throw new Error('The named header did not mount')
			return element
		})

		header.setAttribute('aria-colindex', '9')
		await waitFor(() => {
			expect(header.getAttribute('aria-colindex')).toBe('1')
		})
	})

	it('hydrates a bounded collection seed with both pins before measuring the scrollport', async () => {
		const columns = createColumns<Row>(
			Array.from({ length: 12 }, (_, index) => ({
				id: `c${String(index)}`,
				accessorKey: 'name',
				header: `Column ${String(index)}`,
				width: 100,
				...(index === 0 ? { pinning: 'start' as const } : index === 11 ? { pinning: 'end' as const } : {}),
			})),
		)
		const fixture = (
			<DataGrid
				data={ROWS.slice(0, 1)}
				columns={columns}
				virtualization={{ column: { overscan: 0 } }}
			/>
		)
		const host = document.createElement('div')
		const ids = () =>
			[...host.querySelectorAll('thead th[data-column-id]')].map((cell) => cell.getAttribute('data-column-id'))
		document.body.append(host)
		try {
			vi.stubGlobal('window', undefined)
			vi.stubGlobal('ResizeObserver', undefined)
			try {
				host.innerHTML = renderToString(fixture)
			} finally {
				vi.unstubAllGlobals()
			}
			expect(ids()).toEqual(['c0', 'c1', 'c11'])
			vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(360)
			vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(1200)
			const onRecoverableError = vi.fn()
			const root = hydrateRoot(host, fixture, { onRecoverableError })
			try {
				await act(async () => {})
				expect(onRecoverableError).not.toHaveBeenCalled()
				expect(ids()).toEqual(['c0', 'c1', 'c2', 'c11'])
				expect(host.querySelectorAll('tbody [role="rowheader"]')).toHaveLength(1)
			} finally {
				act(() => {
					root.unmount()
				})
			}
		} finally {
			vi.restoreAllMocks()
			host.remove()
		}
	})

	it.each([false, true])(
		'keeps the footer collection in sync when its leading cell leaves (grouped: %s)',
		async (grouped) => {
			const leaves = Array.from({ length: 30 }, (_, index) => ({
				id: `c${String(index)}`,
				accessorKey: 'name' as const,
				header: `Column ${String(index)}`,
				footer: `Total ${String(index)}`,
				width: 100,
			}))
			const columns = createColumns<Row>(
				grouped
					? Array.from({ length: 6 }, (_, index) => ({
							id: `group${String(index)}`,
							header: `Group ${String(index)}`,
							footer: `Group total ${String(index)}`,
							columns: leaves.slice(index * 5, (index + 1) * 5),
						}))
					: leaves,
			)
			const { container } = renderGrid({ columns, virtualization: { column: true } })
			const port = container.querySelector('[data-slot="table-scroll"]')
			if (!(port instanceof HTMLElement)) throw new Error('The scrollport did not mount')
			Object.defineProperties(port, { clientWidth: { value: 540 }, scrollWidth: { value: 3000 } })

			for (const offset of [0, 414, 415, 900, 1500, 0]) {
				fireEvent.scroll(port, { target: { scrollLeft: offset } })
				await waitFor(() => {
					const headers = container.querySelectorAll('thead th')
					expect(headers.length).toBeGreaterThan(0)
					const footer = [...container.querySelectorAll('tfoot tr:first-child td')].map((cell) => cell.textContent)
					expect(footer).toEqual([...headers].map((header) => header.textContent.replace('Column', 'Total')))
				})
			}
		},
	)
})
