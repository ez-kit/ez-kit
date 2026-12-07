import { expect, test } from '@playwright/test'

test('documentation uses an inset surface without obstructing the sidebar', async ({ page }) => {
	await page.goto('/docs/data-grid/getting-started')
	const layout = page.locator('#nd-notebook-layout')
	await expect(layout).toHaveCSS('background-color', 'rgb(245, 245, 245)')
	await expect
		.poll(() => layout.evaluate((element) => getComputedStyle(element, '::before').backgroundColor))
		.toBe('rgb(255, 255, 255)')
	await page.locator('#nd-sidebar').getByRole('link', { name: 'Data Grid', exact: true }).click()
	await expect(page).toHaveURL(/\/docs\/data-grid$/)
})

test('documentation fills the inset surface when the table of contents moves above the article', async ({ page }) => {
	await page.setViewportSize({ width: 1270, height: 1096 })
	await page.goto('/docs/data-grid')
	const article = page
		.getByRole('article')
		.filter({ has: page.getByRole('heading', { name: 'Data Grid', exact: true }) })
	const toc = page.locator('#nd-toc')
	const tocTrigger = page.locator('[data-toc-popover-trigger]')
	const rightGap = (locator: typeof article) =>
		locator.evaluate((element) =>
			Math.abs(document.documentElement.clientWidth - element.getBoundingClientRect().right),
		)

	await expect(toc).toBeHidden()
	await expect(tocTrigger).toBeVisible()
	await expect.poll(() => rightGap(article)).toBeLessThan(32)
	await tocTrigger.click()
	await expect(page.locator('[data-toc-popover]').getByRole('link', { name: 'Packages' })).toBeVisible()

	await page.setViewportSize({ width: 1440, height: 1096 })
	await expect(tocTrigger).toBeHidden()
	await expect(toc.getByRole('link', { name: 'Packages' })).toBeVisible()
	await expect.poll(() => rightGap(toc)).toBeLessThan(32)
})

for (const { theme, width, background } of [
	{ theme: 'light', width: 1270, background: 'rgb(255, 255, 255)' },
	{ theme: 'dark', width: 390, background: 'rgb(23, 23, 23)' },
]) {
	test(`the ${theme} table of contents fits the inset surface and covers the article`, async ({ page }) => {
		await page.addInitScript((theme) => {
			localStorage.setItem('theme', theme)
		}, theme)
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/docs/data-grid')
		const popover = page.locator('[data-toc-popover]')
		const trigger = popover.locator('[data-toc-popover-trigger]')
		await expect
			.poll(() =>
				trigger.evaluate((button) => {
					const article = document.querySelector('#nd-page')
					const layout = document.querySelector('#nd-notebook-layout')
					if (!article || !layout) return null
					const surface = getComputedStyle(layout, '::before')
					const buttonRect = button.getBoundingClientRect()
					const left = article.getBoundingClientRect().left + parseFloat(surface.marginLeft)
					const right = layout.getBoundingClientRect().right - parseFloat(surface.marginRight)
					return [Math.round(buttonRect.left - left), Math.round(right - buttonRect.right)]
				}),
			)
			.toEqual([1, 1])

		await trigger.click()
		await expect(popover.getByRole('link', { name: 'Packages' })).toBeVisible()
		await expect(popover.locator('header')).toHaveCSS('background-color', background)
		await expect
			.poll(() =>
				popover.locator('[data-toc-popover-content]').evaluate((content) => {
					const rect = content.getBoundingClientRect()
					return content.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.bottom - 4))
				}),
			)
			.toBe(true)
	})
}

test('dark examples match the inset surface', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('theme', 'dark')
	})
	await page.goto('/docs/data-grid/getting-started')
	const layout = page.locator('#nd-notebook-layout')
	await expect
		.poll(() => layout.evaluate((element) => getComputedStyle(element, '::before').backgroundColor))
		.toBe('rgb(23, 23, 23)')
	// The Suspense fallback's iframe can be replaced during hydration.
	await page.getByRole('heading', { name: /render the minimal example/i }).evaluate((heading) => {
		heading.scrollIntoView({ block: 'start' })
	})
	const frame = page.frameLocator('iframe[title="shadcn example: base-plain"]')
	await expect(frame.getByText('User 1', { exact: true })).toBeVisible()
	await expect(frame.locator('html')).toHaveCSS('background-color', 'rgb(23, 23, 23)')
})
