import { expect, test } from '@playwright/test'

test('opens the latest notes and keeps the archive available when switching releases', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 })
	await page.goto('/releases')

	const notes = page.getByRole('article')
	const archive = page.getByRole('complementary', { name: 'Release history' })
	const links = archive.getByRole('link')
	const latestDate = await links.first().locator('time').textContent()
	await expect(notes.getByRole('heading', { level: 1 })).toHaveText(latestDate ?? '')
	await expect(notes.locator('.prose').first()).toBeVisible()
	await expect(links.first()).toHaveAttribute('aria-current', 'page')
	const notesBox = await notes.boundingBox()
	const archiveBox = await archive.boundingBox()
	if (!notesBox || !archiveBox) throw new Error('Release notes or archive are missing')
	expect(archiveBox.x).toBeGreaterThan(notesBox.x + notesBox.width)

	const older = links.nth(1)
	const olderDate = await older.locator('time').textContent()
	await older.click()
	await expect(page).toHaveURL(/\/releases\/.+/)
	await expect(notes.getByRole('heading', { level: 1 })).toHaveText(olderDate ?? '')
	await expect(older).toHaveAttribute('aria-current', 'page')
	await expect(links.first()).toHaveAttribute('href', '/releases')

	await page.setViewportSize({ width: 390, height: 844 })
	await page.getByRole('link', { name: 'Browse release history' }).click()
	await expect(archive.getByRole('heading')).toBeInViewport()
	await links.first().click()
	await expect(page).toHaveURL(/\/releases$/)
	await expect(notes.getByRole('heading', { level: 1 })).toHaveText(latestDate ?? '')
	await expect(notes.getByRole('heading', { level: 1 })).toBeInViewport()
})
