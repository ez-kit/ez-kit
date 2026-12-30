import { expect, test } from '@playwright/test'

const sections = ['color', 'type', 'geometry', 'components', 'patterns']

test('design system shows its foundations and interface sections', async ({ page }) => {
	await page.goto('/design-system')
	await expect(page.locator('main').getByRole('heading', { level: 1 })).toBeVisible()
	for (const id of sections) {
		await expect(page.locator(`#${id}`)).toBeVisible()
	}
	const sectionNav = page.getByRole('navigation', { name: 'Design system sections' })
	const siteKitLink = sectionNav.getByRole('link', { name: 'Site kit' })
	await expect(siteKitLink).toHaveAttribute('href', '#patterns')
	await siteKitLink.click()
	await expect(page).toHaveURL(/\/design-system#patterns$/)
})

test('design system theme switch changes theme with the keyboard', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('theme', 'light')
	})
	await page.goto('/design-system')
	const themeSwitch = page.getByRole('switch', { name: 'Toggle dark theme' })
	await expect(themeSwitch).toBeEnabled()
	await expect(themeSwitch).toHaveAttribute('aria-checked', 'false')
	await themeSwitch.focus()
	await page.keyboard.press('Space')
	await expect(themeSwitch).toHaveAttribute('aria-checked', 'true')
	await expect(page.locator('html')).toHaveClass(/\bdark\b/)
	await page.keyboard.press('Space')
	await expect(themeSwitch).toHaveAttribute('aria-checked', 'false')
	await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
})

test('design system stays within the mobile viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto('/design-system')
	await expect(page.locator('main').getByRole('heading', { level: 1 })).toBeVisible()
	await expect(page.getByRole('switch', { name: 'Toggle dark theme' })).toBeVisible()
	await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('density control updates its pressed state', async ({ page }) => {
	await page.goto('/design-system')
	const density = page.getByRole('group', { name: 'Preview density' })
	const comfortable = density.getByRole('button', { name: 'Comfortable' })
	const compact = density.getByRole('button', { name: 'Compact' })
	await expect(comfortable).toHaveAttribute('aria-pressed', 'true')
	await expect(compact).toHaveAttribute('aria-pressed', 'false')
	await compact.click()
	await expect(compact).toHaveAttribute('aria-pressed', 'true')
	await expect(comfortable).toHaveAttribute('aria-pressed', 'false')
})
