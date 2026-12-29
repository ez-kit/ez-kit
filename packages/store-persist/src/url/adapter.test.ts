import { expect, it, vi } from 'vitest'

import { SourceMutationCancelledError } from '../source-errors'

import { createUrlPort } from './adapter'

type Command = { target: string; accept(): void; fail(error: Error): void }

function command(commands: Command[], index: number) {
	const item = commands[index]
	if (!item) throw new Error('Missing navigation ' + String(index))
	return item
}

function setup() {
	const commands: Command[] = []
	const port = createUrlPort({
		read: () => new URLSearchParams('page=5&foreign=keep'),
		pending: () => true,
		commit: (next, history) =>
			new Promise<void>((accept, fail) => {
				commands.push({ target: history + ':' + next.toString(), accept, fail })
			}),
		subscribe: () => () => undefined,
	})
	const owner = Symbol()
	const page = port.set(new Map([['page', '9']]), 'push', owner)
	const sort = () => port.set(new Map([['sort', 'name']]), 'replace', Symbol())
	return { commands, port, owner, page, sort }
}

it('settles both edits only when the replacement commits', async () => {
	const { commands, page, sort } = setup()
	await Promise.resolve()
	const settled = vi.fn()
	const result = Promise.all([page, sort()]).then(settled)
	await Promise.resolve()
	expect(command(commands, 1).target).toBe('push:page=9&foreign=keep&sort=name')
	command(commands, 0).fail(new Error('superseded'))
	await Promise.resolve()
	expect(settled).not.toHaveBeenCalled()
	command(commands, 1).accept()
	await result
	expect(settled).toHaveBeenCalledOnce()
})

it('propagates a real navigation error to every surviving writer', async () => {
	const { commands, page, sort } = setup()
	const result = Promise.allSettled([page, sort()])
	const reason = new Error('navigation failed')
	await Promise.resolve()
	expect(commands).toHaveLength(1)
	command(commands, 0).fail(reason)
	expect(await result).toEqual([
		{ status: 'rejected', reason },
		{ status: 'rejected', reason },
	])
})

it('drops queued edits by activation and allows a fresh write after return', async () => {
	const { port, commands, owner, page, sort } = setup()
	const stale = expect(page).rejects.toBeInstanceOf(SourceMutationCancelledError)
	port.discard(owner)
	const sibling = sort()
	const fresh = port.set(new Map([['page', '6']]), 'replace', Symbol())
	await stale
	expect(commands).toHaveLength(1)
	expect(command(commands, 0).target).toBe('replace:page=6&foreign=keep&sort=name')
	command(commands, 0).accept()
	await Promise.all([sibling, fresh])
})

it('leaves dispatched navigation to the router and excludes disconnected edits from later writes', async () => {
	const { port, commands, owner, page, sort } = setup()
	const stale = expect(page).rejects.toBeInstanceOf(SourceMutationCancelledError)
	await Promise.resolve()
	port.discard(owner)
	await stale
	expect(commands).toHaveLength(1)
	const sibling = sort()
	await Promise.resolve()
	expect(command(commands, 1).target).toBe('replace:page=5&foreign=keep&sort=name')
	command(commands, 0).accept()
	command(commands, 1).accept()
	await sibling
})
