import { createColumns, createTable } from '@ez-kit/data-grid-core'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { prepareDataGridTable } from '../prepare-table'
import { renderWithComponents, TEST_FEATURES } from '../test-utils'

import { DataGrid } from './data-grid'
import { KeyboardNavigationProvider } from './keyboard-navigation/context'

import type { GridFeatures } from '../types'

type RecordRow = { id: string }
const records = Array.from({ length: 40 }, (_, index) => ({ id: `r${String(index)}` }))
const columns = createColumns<RecordRow>(
	Array.from({ length: 20 }, (_, index) => ({
		id: `c${String(index)}`,
		header: `Column ${String(index)}`,
		width: 100,
		accessorFn: (row: RecordRow) => `${row.id}:c${String(index)}`,
	})),
)

function tracks(row: Element | null) {
	return Array.from(row?.querySelectorAll<HTMLElement>('[data-column-id]') ?? [], (cell) => ({
		id: cell.getAttribute('data-column-id'),
		index: cell.getAttribute('aria-colindex'),
		start: cell.style.getPropertyValue('--dg-column-start'),
	}))
}

function renderForms(creatingMode: 'row' | 'pin-row' = 'pin-row') {
	vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
	vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(2200)
	vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(180)
	const saveEdit = vi.fn()
	const saveDraft = vi.fn()
	const validateEdit = vi.fn(() => null)
	const validateDraft = vi.fn(() => null)
	const onStateChange = vi.fn()
	const table = prepareDataGridTable(
		createTable<GridFeatures, RecordRow>({
			features: TEST_FEATURES,
			data: records,
			columns,
			getRowId: (row) => row.id,
			editing: { mode: 'row', onSave: saveEdit, validateOn: 'blur', validate: validateEdit },
			creating: { mode: creatingMode, onSave: saveDraft, validateOn: 'blur', validate: validateDraft },
			virtualization: { row: { estimateSize: 40, overscan: 0 }, column: { overscan: 0 } },
			onStateChange,
		}),
	)
	const { container } = renderWithComponents(
		<KeyboardNavigationProvider enabled>
			<DataGrid table={table} />
		</KeyboardNavigationProvider>,
	)
	const port = container.querySelector<HTMLElement>('[data-scrollport]')
	if (!port) throw new Error('Missing scrollport')

	const scroll = (left: number, top: number) => fireEvent.scroll(port, { target: { scrollLeft: left, scrollTop: top } })
	return { table, container, scroll, onStateChange, saveEdit, saveDraft, validateEdit, validateDraft }
}

afterEach(() => {
	vi.restoreAllMocks()
})

describe('windowed inline forms', () => {
	it('unmounts active row editors along either axis and restores their values without writes or commits', () => {
		const { table, container, scroll, onStateChange, saveEdit, validateEdit } = renderForms()
		act(() => {
			table.editing.start('r0')
		})
		fireEvent.change(screen.getByDisplayValue('r0:c0'), { target: { value: 'Edited' } })
		const snapshot = table.editing.getState()
		onStateChange.mockClear()

		scroll(900, 0)
		expect(container.querySelector('[data-row-id="r0"]')).toBeInTheDocument()
		expect(screen.queryByDisplayValue('Edited')).not.toBeInTheDocument()
		scroll(0, 900)
		expect(container.querySelector('[data-row-id="r0"]')).not.toBeInTheDocument()
		expect(screen.queryByDisplayValue('Edited')).not.toBeInTheDocument()
		scroll(0, 0)

		expect(screen.getByDisplayValue('Edited')).not.toHaveFocus()
		expect(table.editing.getState()).toBe(snapshot)
		expect(saveEdit).not.toHaveBeenCalled()
		expect(validateEdit).not.toHaveBeenCalled()
		expect(onStateChange).not.toHaveBeenCalled()
	})

	it('uses the projected data tracks for creating cells and restores an evicted draft field', () => {
		const { table, container, scroll, onStateChange, saveDraft, validateDraft } = renderForms()
		act(() => {
			table.creating.setValue('c0', 'New draft')
		})
		const snapshot = table.creating.getState()
		onStateChange.mockClear()

		const draftRow = () => container.querySelector('[data-creating-row]')
		const dataRow = () => container.querySelector('[data-row-id="r0"]')
		const before = tracks(draftRow())
		expect(before).toContainEqual({ id: 'c0', index: '1', start: '1' })
		expect(before).toEqual(tracks(dataRow()))

		scroll(900, 0)
		const after = tracks(draftRow())
		expect(after).not.toEqual(before)
		expect(after).toContainEqual({ id: 'c9', index: '10', start: '10' })
		expect(after).toEqual(tracks(dataRow()))
		expect(screen.queryByDisplayValue('New draft')).not.toBeInTheDocument()
		scroll(0, 0)

		expect(tracks(draftRow())).toEqual(before)
		expect(screen.getByDisplayValue('New draft')).not.toHaveFocus()
		expect(table.creating.getState()).toBe(snapshot)
		expect(saveDraft).not.toHaveBeenCalled()
		expect(validateDraft).not.toHaveBeenCalled()
		expect(onStateChange).not.toHaveBeenCalled()
	})

	it('leaves Escape in a creating input to the draft even with grid navigation enabled', () => {
		const { table, saveDraft } = renderForms('row')
		act(() => {
			table.creating.start()
		})
		expect(screen.getByRole('grid')).toBeInTheDocument()
		const input = screen.getByRole('textbox', { name: 'Column 0' })
		act(() => {
			input.focus()
		})
		fireEvent.change(input, { target: { value: 'Abandon this draft' } })
		fireEvent.keyDown(input, { key: 'Escape' })

		expect(table.creating.getState().isOpen).toBe(false)
		expect(screen.queryByDisplayValue('Abandon this draft')).not.toBeInTheDocument()
		expect(saveDraft).not.toHaveBeenCalled()
	})

	it.each(['Enter', 'F2'])('lets %s enter the input from a focused row-mode edit cell', (key) => {
		const { table, container } = renderForms()
		act(() => {
			table.editing.start('r0')
		})
		const cell = container.querySelector<HTMLElement>('[data-row-id="r0"] [data-column-id="c0"]')
		if (!cell) throw new Error('Missing edit cell')
		act(() => {
			cell.focus()
		})
		expect(cell).toHaveFocus()

		fireEvent.keyDown(cell, { key })

		expect(screen.getByDisplayValue('r0:c0')).toHaveFocus()
	})
})
