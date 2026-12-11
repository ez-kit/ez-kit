import { expect, test } from '@playwright/test'

const guides = {
	heroui: [
		{ example: 'modal', opener: 'Open Modal', title: 'Save draft?', role: 'dialog', action: 'Save' },
		{
			example: 'alert-dialog',
			opener: 'Open Alert dialog',
			title: 'Delete draft?',
			role: 'alertdialog',
			action: 'Delete',
		},
		{ example: 'drawer', opener: 'Open Drawer', title: 'Draft details', role: 'dialog', action: 'Approve' },
	],
	shadcn: [
		{ example: 'dialog', opener: 'Open Dialog', title: 'Save draft?', role: 'dialog', action: 'Save' },
		{
			example: 'alert-dialog',
			opener: 'Open Alert dialog',
			title: 'Delete draft?',
			role: 'alertdialog',
			action: 'Delete',
		},
		{ example: 'sheet', opener: 'Open Sheet', title: 'Draft settings', role: 'dialog', action: 'Apply' },
		{ example: 'drawer', opener: 'Open Drawer', title: 'Draft details', role: 'dialog', action: 'Approve' },
	],
} as const

for (const [kit, examples] of Object.entries(guides)) {
	test(`${kit} guide runs every example and shows its source`, async ({ page }) => {
		test.setTimeout(120_000)
		await page.goto(`/docs/overlay-react/${kit}`)
		for (const { example, opener, title, role, action } of examples) {
			const iframe = page.getByTitle(`${kit} example: overlay/${example}`, { exact: true })
			await iframe.scrollIntoViewIfNeeded()
			const frame = iframe.contentFrame()
			const open = frame.getByRole('button', { name: opener, exact: true })
			await open.click()
			const dialog = frame.getByRole(role, { name: title, exact: true })
			await expect(dialog).toBeVisible()
			await dialog.getByRole('button', { name: action, exact: true }).click()
			await expect(dialog).toHaveCount(0)
			await expect(frame.getByRole('status')).not.toBeEmpty()

			if (kit === 'heroui' && example !== 'alert-dialog') {
				await open.click()
				await dialog.getByRole('button', { name: 'Close', exact: true }).click()
				await expect(dialog).toHaveCount(0)
				await expect(frame.getByRole('status')).toBeEmpty()
			}

			const source = iframe.locator('xpath=../../..')
			const showCode = source.getByRole('button', { name: 'Show all' })
			await showCode.click()
			await expect(source.locator('pre').first()).toContainText('overlay.open')
		}
	})
}

test('HeroUI opens the same component with different props', async ({ page }) => {
	await page.goto('/docs/overlay-react/heroui#open-a-reusable-component')
	const iframe = page.getByTitle('heroui example: overlay/component-props', { exact: true })
	await iframe.scrollIntoViewIfNeeded()
	const frame = iframe.contentFrame()

	await frame.getByRole('button', { name: 'View release notes' }).click()
	const release = frame.getByRole('dialog', { name: 'Release notes' })
	await expect(release).toContainText('Summarize the changes users will see in the next release.')
	await release.getByRole('button', { name: 'Close', exact: true }).click()
	await expect(release).toHaveCount(0)

	await frame.getByRole('button', { name: 'View changelog' }).click()
	await expect(frame.getByRole('dialog', { name: 'Changelog' })).toContainText(
		'Record fixes and improvements by version.',
	)

	const source = iframe.locator('xpath=../../..')
	await source.getByRole('button', { name: 'Show all' }).click()
	await expect(source.locator('pre').first()).toContainText('overlay.open(DraftDialog, {')
})

test('HeroUI refreshes inline props while the modal stays open', async ({ page }) => {
	await page.goto('/docs/overlay-react/heroui#update-an-open-modal')
	const iframe = page.getByTitle('heroui example: overlay/session-update', { exact: true })
	await iframe.scrollIntoViewIfNeeded()
	const frame = iframe.contentFrame()
	await frame.getByRole('button', { name: 'Open draft details' }).click()

	const dialog = frame.getByRole('dialog', { name: 'Draft details' })
	const status = dialog.getByRole('status')
	const refresh = dialog.getByRole('button', { name: 'Refresh details' })
	await expect(status).toHaveText('Revision 1 · Showing saved details')
	await refresh.click()
	await expect(status).toHaveText('Revision 2 · Latest details loaded')
	await refresh.click()
	await expect(status).toHaveText('Revision 3 · Latest details loaded')
	await expect(refresh).toBeFocused()
	await expect(dialog).toBeVisible()

	const source = iframe.locator('xpath=../../..')
	await source.getByRole('button', { name: 'Show all' }).click()
	await expect(source.locator('pre').first()).toContainText('session.update')
})

test('opens a modal through imported commands from the overview', async ({ page }) => {
	await page.goto('/docs/overlay-react#open-without-a-hook')
	const iframe = page.getByTitle('heroui example: overlay/imported-overlay', { exact: true })
	await iframe.scrollIntoViewIfNeeded()
	const frame = iframe.contentFrame()
	await frame.getByRole('button', { name: 'Show upload result' }).click()
	const dialog = frame.getByRole('dialog', { name: 'Upload complete' })
	await expect(dialog).toContainText('release-notes.pdf is ready to share.')
	await dialog.getByRole('button', { name: 'Done' }).click()
	await expect(dialog).toHaveCount(0)
})

for (const base of ['baseui', 'react-aria']) {
	test(`shadcn ${base} opens each registry wrapper and waits for native exit`, async ({ page }) => {
		await page.goto('/docs/overlay-react/shadcn')
		const iframe = page.getByTitle(`shadcn example: overlay/${base}`, { exact: true })
		await iframe.scrollIntoViewIfNeeded()
		const frame = iframe.contentFrame()

		await expect(frame.locator('[data-overlay-exit]')).toBeAttached()
		await frame.locator('head').evaluate((head) => {
			const style = head.ownerDocument.createElement('style')
			style.textContent = `
				@keyframes project-backdrop-exit { from { opacity: 1 } to { opacity: 0 } }
				@keyframes project-content-exit { from { opacity: 1 } to { opacity: 0 } }
				[data-slot$="-overlay"]:is([data-closed], [data-exiting]) {
					animation: project-backdrop-exit 650ms linear !important;
				}
				:is([data-slot$="-content"], [data-slot="drawer-popup"]):is([data-closed], [data-exiting]) {
					animation: project-content-exit 150ms linear !important;
				}
			`
			head.append(style)
			const status = head.ownerDocument.querySelector('[data-overlay-exit]')
			if (!status) throw new Error('Expected the session status')
			const completed = new Set<string>()
			head.ownerDocument.addEventListener('animationstart', (event) => {
				if (!event.animationName.startsWith('project-') || !(event.target instanceof HTMLElement)) return
				if (event.animationName === 'project-content-exit') {
					completed.clear()
					status.removeAttribute('data-finished-animations')
				}
				const animation = event.target
					.getAnimations()
					.find((entry) => entry instanceof CSSAnimation && entry.animationName === event.animationName)
				// Native presence may remove an element as soon as its finished promise
				// resolves, before the CSS animationend event reaches the document.
				void animation?.finished.then(
					() => {
						completed.add(event.animationName)
						status.setAttribute('data-finished-animations', [...completed].sort().join(','))
					},
					() => undefined,
				)
			})
		})

		for (const name of ['Dialog', 'AlertDialog', 'Sheet', 'Drawer']) {
			const open = frame.getByRole('button', { name: `Open ${name}`, exact: true })
			await open.click()
			const dialog = frame.getByRole(name === 'AlertDialog' ? 'alertdialog' : 'dialog', {
				name: `${name} demo`,
			})
			await expect(dialog).toBeVisible()
			const description = 'Confirm this action or close the overlay to try another one.'
			await expect(dialog.getByText(description)).toBeVisible()
			if (base === 'baseui' || name === 'Drawer') {
				await expect(dialog).toHaveAccessibleDescription(description)
			}
			await dialog.getByRole('button', { name: 'Confirm' }).click()
			const status = frame.locator('[data-overlay-exit]')
			await expect(status).toHaveText(`${name} confirmed`)
			await expect(status).toHaveAttribute('data-overlay-exit', 'pending')
			await expect(status).toHaveAttribute('data-overlay-exit', 'closed')
			await expect(status).toHaveAttribute('data-finished-animations', 'project-backdrop-exit,project-content-exit')
			await expect(dialog).toHaveCount(0)
			await expect(open).toBeFocused()

			await open.click()
			await page.keyboard.press('Escape')
			await expect(status).toHaveText(`${name} closed (escape)`)
			await expect(status).toHaveAttribute('data-overlay-exit', 'closed')
			await expect(open).toBeFocused()
		}

		const source = iframe.locator('xpath=../../..')
		await source.getByRole('button', { name: 'Show all' }).click()
		await expect(source.locator('pre').first()).toContainText('overlay.open')
		await expect(source.locator('pre').first()).toContainText(`@/components/overlay-react/${base}/overlay`)
	})
}
