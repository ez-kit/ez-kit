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
