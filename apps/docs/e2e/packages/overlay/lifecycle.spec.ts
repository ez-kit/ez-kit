import { expect, test } from '../../fixtures'

test.beforeEach(async ({ page, kit }) => {
	await page.goto(`/examples/${kit}/overlay`)
	await page.waitForFunction(() => {
		const opener = document.querySelector('button')
		return opener && Object.keys(opener).some((key) => key.startsWith('__reactFiber'))
	})
})

for (const presentation of ['modal', 'sheet'] as const) {
	test(`opens, traps focus and saves from the ${presentation}`, async ({ page }) => {
		const opener = page.getByRole('button', { name: `Edit in ${presentation}` })
		await opener.click()
		const dialog = page.getByRole('dialog', { name: 'Edit item' })
		await expect(dialog).toHaveAccessibleDescription('Change the name and save the item.')
		await expect(dialog.getByRole('heading', { name: 'Edit item' })).toBeVisible()
		await expect(dialog.getByTestId('overlay-example-footer').getByRole('button', { name: 'Close' })).toBeVisible()
		await expect.poll(() => dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true)
		await page.keyboard.press('Shift+Tab')
		await page.keyboard.press('Tab')
		await expect.poll(() => dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true)
		await dialog.getByRole('textbox', { name: 'Name' }).fill('Updated item')
		await dialog.getByRole('button', { name: 'Save' }).click()
		await expect(page.getByTestId('overlay-result')).toHaveText('Saved Updated item')
		await expect(page.getByTestId('overlay-presence')).toHaveText('Removed')
		await expect(dialog).toHaveCount(0)
		await expect(opener).toBeFocused()
	})

	test(`retains the ${presentation} until both native exit animations finish`, async ({ kit, page }) => {
		const backdropSelector = kit === 'shadcn' ? '[data-slot$="-overlay"]' : '[data-overlay-backdrop]'
		const first = kit === 'shadcn' ? 'content' : 'backdrop'
		await page.addStyleTag({
			content: `
			@keyframes test-overlay-exit { from { opacity: 1 } to { opacity: 0 } }
			${backdropSelector}:is([data-state="closed"], [data-exiting]) {
				animation: test-overlay-exit ${first === 'backdrop' ? '70ms' : '450ms'} linear !important;
			}
			[data-overlay-content]:is([data-state="closed"], [data-exiting]) {
				animation: test-overlay-exit ${first === 'content' ? '70ms' : '450ms'} linear !important;
			}
		`,
		})
		const diagnostics: string[] = []
		page.on('console', (entry) => {
			if (entry.text().includes('exceeded its exit timeout')) diagnostics.push(entry.text())
		})
		await page.getByRole('button', { name: `Edit in ${presentation}` }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit item' })
		await page.evaluate(
			({ backdropSelector, first }) => {
				const content = document.querySelector<HTMLElement>('[data-overlay-content]')
				const backdrop = document.querySelector(backdropSelector)
				const result = document.querySelector('[data-testid="overlay-result"]')
				const presence = document.querySelector<HTMLElement>('[data-testid="overlay-presence"]')
				if (!content || !backdrop || !result || !presence) throw new Error('Expected mounted overlay parts')

				const animations = new Map<string, Animation>()

				const completeInOrder = async (short: Animation, long: Animation) => {
					presence.dataset.exitDurations = [short.effect?.getTiming().duration, long.effect?.getTiming().duration].join(
						',',
					)
					short.finish()
					await short.finished
					const slow = first === 'content' ? backdrop : content
					presence.dataset.presentAfterShortExit = String(slow.isConnected)
					presence.dataset.pendingAfterShortExit = String(presence.textContent !== 'Removed')
					long.finish()
					await long.finished
					presence.dataset.completedExits = 'both'
				}
				for (const [part, node] of [
					['backdrop', backdrop],
					['content', content],
				] as const) {
					const exit = new MutationObserver(() => {
						const animation = node
							.getAnimations()
							.find((candidate) => candidate instanceof CSSAnimation && candidate.animationName === 'test-overlay-exit')
						if (!animation) return
						exit.disconnect()
						// Drive the real CSS animations independently of the test runner's frame rate.
						animation.pause()
						animations.set(part, animation)
						const short = animations.get(first)
						const long = animations.get(first === 'content' ? 'backdrop' : 'content')
						if (short && long) {
							void completeInOrder(short, long).catch((error: unknown) => {
								presence.dataset.animationError = String(error)
							})
						}
					})
					exit.observe(node, { attributes: true, attributeFilter: ['data-state', 'data-exiting'] })
				}
				const observer = new MutationObserver(() => {
					if (result.textContent !== 'cancel') return
					presence.dataset.contentAtClose = String(content.isConnected)
					observer.disconnect()
				})
				observer.observe(result, { childList: true, subtree: true, characterData: true })
			},
			{ backdropSelector, first },
		)
		await dialog.getByRole('button', { name: 'Close', exact: true }).press('Enter')
		await expect(page.getByTestId('overlay-result')).toHaveText('cancel')
		const presence = page.getByTestId('overlay-presence')
		await expect(presence).toHaveText('Removed')
		await expect(presence).toHaveAttribute('data-content-at-close', 'true')
		await expect(presence).toHaveAttribute('data-exit-durations', '70,450')
		expect(diagnostics).toEqual([])
		await expect(presence).toHaveAttribute('data-present-after-short-exit', 'true')
		await expect(presence).toHaveAttribute('data-pending-after-short-exit', 'true')
		await expect(presence).toHaveAttribute('data-completed-exits', 'both')
		await expect(page.locator(`${backdropSelector}, [data-overlay-content]`)).toHaveCount(0)
	})
}

test('reduced motion, outside dismissal and typed prop updates', async ({ kit, page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.getByRole('button', { name: 'View details' }).click()
	const dialog = page.getByRole('dialog', { name: 'Details' })
	await expect(dialog).toContainText('Loading…')
	await dialog.getByRole('button', { name: 'Update details' }).click()
	await expect(dialog).toContainText('Inventory loaded')
	await page.mouse.click(10, 10)
	await expect(page.getByTestId('overlay-result')).toHaveText(kit === 'shadcn' ? 'outside' : /outside|programmatic/)
	await expect(page.getByTestId('overlay-presence')).toHaveText('Removed')
	await expect(dialog).toHaveCount(0)
	await expect(page.getByRole('button', { name: 'View details' })).toBeFocused()
})

test('restores a replacement when the captured opener unmounts', async ({ page }) => {
	await page.getByRole('button', { name: 'Edit in modal' }).click()
	const dialog = page.getByRole('dialog', { name: 'Edit item' })
	await dialog.getByRole('button', { name: 'Remove opener' }).click()
	await dialog.getByRole('button', { name: 'Close', exact: true }).click()
	await expect(page.getByRole('button', { name: 'Restore opener' })).toBeFocused()
})

test('dismisses the top dialog and coordinates focus when closing the stack', async ({ page }) => {
	const opener = page.getByRole('button', { name: 'Edit in modal' })
	await opener.click()
	const edit = page.getByRole('dialog', { name: 'Edit item' })
	await edit.getByRole('button', { name: 'Reset draft' }).click()
	const confirmation = page.getByRole('dialog', { name: 'Reset name?' })
	await expect.poll(() => confirmation.evaluate((node) => node.contains(document.activeElement))).toBe(true)
	await page.keyboard.press('Escape')
	await expect(confirmation).toHaveCount(0)
	await expect(edit).toBeVisible()
	await expect(edit.getByRole('button', { name: 'Reset draft' })).toBeFocused()
	await edit.getByRole('button', { name: 'Reset draft' }).click()
	await confirmation.getByRole('button', { name: 'Close all' }).click()
	await expect(page.getByRole('dialog')).toHaveCount(0)
	await expect(opener).toBeFocused()
})

test('settles disposal without waiting for exit and restores the provider fallback', async ({ page }) => {
	await page.getByRole('button', { name: 'Edit in sheet' }).click()
	await page.getByRole('button', { name: 'Unmount provider' }).click()
	await expect(page.getByTestId('overlay-result')).toHaveText('provider-unmounted')
	await expect(page.getByTestId('overlay-presence')).toHaveText('Removed')
	await expect(page.getByRole('dialog')).toHaveCount(0)
	await expect(page.getByRole('heading', { name: 'Inventory' })).toBeFocused()
})

test('runs an inline confirmation in a managed alert dialog', async ({ page }) => {
	const opener = page.getByRole('button', { name: 'Show alert' })
	await opener.click()
	const alert = page.getByRole('alertdialog', { name: 'Confirm alert' })
	await alert.getByRole('button', { name: 'Confirm', exact: true }).click()
	await expect(page.getByTestId('overlay-result')).toHaveText('Saved true')
	await expect(alert).toHaveCount(0)
	await expect(opener).toBeFocused()
})

test('runs an inline confirmation in a managed Vaul drawer', async ({ page, kit }) => {
	test.skip(kit !== 'shadcn', 'Vaul belongs to the shadcn adapter')
	const opener = page.getByRole('button', { name: 'Show drawer' })
	await opener.click()
	const drawer = page.getByRole('dialog', { name: 'Confirm drawer' })
	await drawer.getByRole('button', { name: 'Confirm', exact: true }).click()
	await expect(page.getByTestId('overlay-result')).toHaveText('Saved true')
	await expect(drawer).toHaveCount(0)
	await expect(opener).toBeFocused()
})
