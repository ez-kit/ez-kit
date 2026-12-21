// @vitest-environment node
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { describeHostSlot, parseHostSlots, readHostSlots } from './composition-slots/host-slots'

/**
 * Guards that composing a data grid never requires hand-writing one of its host elements.
 *
 * A `data-slot` literal is the contract between the react package and the kits' stylesheets, and
 * it belongs in the package. Until the header slot components existed, `<div
 * data-slot='header-main'>` was written out at eleven call sites — every layout preset, example
 * and docs snippet that composes a `HeaderCell` — because the render function is all-or-nothing
 * and there was nothing else to return. Renaming that slot would have gone red in two
 * stylesheets and silent in all eleven.
 *
 * Consumer composition obtains structural attributes from the grid components and row scope.
 */

const REPO_ROOT = resolve(__dirname, '../../..')

/** Where a grid is composed rather than implemented: docs examples, docs prose, the presets. */
const COMPOSITION_ROOTS = [
	'apps/docs/shared/data-grid',
	'apps/docs/content/docs/data-grid',
	'packages/data-grid/react/react/src/layouts',
].map((path) => resolve(REPO_ROOT, path))

describe('composition never hand-writes a slot', () => {
	it('uses grid components and row props in composition', () => {
		const hosts = readHostSlots(COMPOSITION_ROOTS, REPO_ROOT)
		expect(hosts.map(describeHostSlot)).toEqual([])
	})

	it('detects an authored slot without flagging a grid component', () => {
		const file = 'example.mdx'
		const source = ['<DataGrid.Row row={row} />', "<tr data-slot='tr' />"].join('\n')
		expect(parseHostSlots(source, file)).toEqual([{ file, tag: 'tr', slot: 'tr', at: 'example.mdx:2' }])
	})
})

describe('describeHostSlot', () => {
	it('names the component to use when the slot has one', () => {
		const message = describeHostSlot({ slot: 'header-main', tag: 'div', file: 'a/b.tsx', at: 'a/b.tsx:12' })

		expect(message).toContain('a/b.tsx:12')
		expect(message).toContain('<DataGrid.HeaderMain>')
	})

	it('says so when the slot has none, rather than inventing a remedy', () => {
		const message = describeHostSlot({ slot: 'tr', tag: 'tr', file: 'a/b.mdx', at: 'a/b.mdx:3' })

		expect(message).toContain('no namespace component renders this slot')
	})
})
