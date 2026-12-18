import { createColumns } from '@ez-kit/data-grid-core'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TEST_FEATURES, testComponents } from '../test-utils'
import { useDataGrid } from '../use-data-grid'

import { DataGrid } from './data-grid'

const DATA = [{ name: 'Alice', score: 3 }]
const COLUMNS = createColumns<(typeof DATA)[number]>([{ accessorKey: 'name' }, { accessorKey: 'score' }])

function Fixture({ onSave, initiallyMounted = true }: { onSave: () => void; initiallyMounted?: boolean }) {
	const [mounted, setMounted] = useState(initiallyMounted)
	const table = useDataGrid({
		features: TEST_FEATURES,
		data: DATA,
		columns: COLUMNS,
		editing: { mode: 'cell', onSave },
	})
	return (
		<>
			<button
				onClick={() => {
					setMounted(!mounted)
				}}
			>
				Toggle name
			</button>
			<button>Outside</button>
			<button
				onClick={() => {
					table.editing.startCell('0', 'name')
				}}
			>
				Start an edit
			</button>
			<DataGrid
				table={table}
				components={testComponents}
			>
				<DataGrid.Table>{mounted ? <DataGrid.Body /> : null}</DataGrid.Table>
			</DataGrid>
		</>
	)
}

function startEdit() {
	fireEvent.doubleClick(screen.getByText('Alice'))
	fireEvent.change(screen.getByDisplayValue('Alice'), { target: { value: 'Alicia' } })
}

describe('cell edit session', () => {
	it('preserves the value and leaves focus alone when an editor remounts', async () => {
		const onSave = vi.fn()
		render(<Fixture onSave={onSave} />)
		startEdit()
		const toggle = screen.getByRole('button', { name: 'Toggle name' })

		fireEvent.click(toggle)
		expect(screen.queryByDisplayValue('Alicia')).toBeNull()
		await act(async () => {})
		const focusedWhileAbsent = document.activeElement
		fireEvent.click(toggle)

		expect(screen.getByDisplayValue('Alicia')).toBeTruthy()
		expect(document.activeElement).toBe(focusedWhileAbsent)
		expect(onSave).not.toHaveBeenCalled()
	})

	it('commits once on an outside pointer and its following focus event with the editor absent', async () => {
		const onSave = vi.fn()
		render(<Fixture onSave={onSave} />)
		startEdit()
		fireEvent.click(screen.getByRole('button', { name: 'Toggle name' }))
		await act(async () => {})
		const outside = screen.getByRole('button', { name: 'Outside' })

		fireEvent.pointerDown(outside)
		fireEvent.focusIn(outside)

		await waitFor(() => {
			expect(onSave).toHaveBeenCalledTimes(1)
		})
	})

	it('retains the session after an imperatively opened editor mounts and is evicted', async () => {
		const onSave = vi.fn()
		render(
			<Fixture
				onSave={onSave}
				initiallyMounted={false}
			/>,
		)
		fireEvent.click(screen.getByRole('button', { name: 'Start an edit' }))
		await act(
			async () =>
				new Promise<void>((resolve) =>
					requestAnimationFrame(() => {
						resolve()
					}),
				),
		)

		const toggle = screen.getByRole('button', { name: 'Toggle name' })
		fireEvent.click(toggle)
		expect(screen.getByDisplayValue('Alice')).toBeTruthy()
		fireEvent.click(toggle)
		expect(screen.queryByDisplayValue('Alice')).toBeNull()

		fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }))
		await waitFor(() => {
			expect(onSave).toHaveBeenCalledTimes(1)
		})
	})

	it('ignores a scrollbar press but commits a press in the scrollport interior', async () => {
		const onSave = vi.fn()
		const { container } = render(<Fixture onSave={onSave} />)
		startEdit()
		const scrollport = container.querySelector('[data-scrollport]')
		if (!scrollport) throw new Error('Missing scrollport')
		vi.spyOn(scrollport, 'clientWidth', 'get').mockReturnValue(100)
		vi.spyOn(scrollport, 'clientHeight', 'get').mockReturnValue(100)

		fireEvent(scrollport, new MouseEvent('pointerdown', { bubbles: true, clientX: 105, clientY: 10 }))
		expect(onSave).not.toHaveBeenCalled()
		expect(screen.getByDisplayValue('Alicia')).toBeTruthy()
		fireEvent(scrollport, new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }))
		await waitFor(() => {
			expect(onSave).toHaveBeenCalledTimes(1)
		})
	})
})
