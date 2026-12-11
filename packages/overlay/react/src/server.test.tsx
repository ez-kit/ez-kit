/** @vitest-environment node */
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'

import { OverlayProvider, createOverlay, useOverlay } from './index'

import type { OverlayApi } from './index'

it('creates an isolated empty snapshot per SSR request without reading the DOM', () => {
	const commands: OverlayApi[] = []
	function Client() {
		commands.push(useOverlay())
		return <span>Server content</span>
	}

	for (let request = 0; request < 2; request++) {
		expect(
			renderToString(
				<OverlayProvider>
					<Client />
				</OverlayProvider>,
			),
		).toBe('<span>Server content</span>')
	}
	expect(commands[0]).not.toBe(commands[1])
	const command = commands[0]
	if (!command) throw new Error('Expected an SSR command facade')
	expect(() => command.open(() => null)).toThrow('server rendering')
})

it('does not attach importable overlay commands during SSR', () => {
	const overlay = createOverlay()
	expect(
		renderToString(
			<OverlayProvider overlay={overlay}>
				<span>Server content</span>
			</OverlayProvider>,
		),
	).toBe('<span>Server content</span>')
	expect(() => overlay.open(() => null)).toThrow('Mount an OverlayProvider')
})
