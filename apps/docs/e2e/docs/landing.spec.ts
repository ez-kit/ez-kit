import { expect, test } from '@playwright/test'

test('landing demos update data and switch implementations', async ({ page }) => {
	await page.goto('/')
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

	for (const kit of ['shadcn', 'heroui'] as const) {
		if (kit === 'heroui') await page.getByRole('button', { name: 'HeroUI' }).click()
		const frame = page.frameLocator(`iframe[title="${kit} example: landing-grid"]`)
		const firstRow = frame.locator('tbody tr').first()
		await expect(firstRow).toContainText('NVDA')
		const initialText = await firstRow.innerText()
		const trend = firstRow.locator('svg[aria-label="Recent simulated price trend"] polyline')
		const initialPoints = await trend.getAttribute('points')
		await expect.poll(() => firstRow.innerText(), { timeout: 10_000 }).not.toBe(initialText)
		await expect.poll(() => trend.getAttribute('points'), { timeout: 10_000 }).not.toBe(initialPoints)
	}

	await page.locator('iframe[title="shadcn example: form-landing"]').scrollIntoViewIfNeeded()
	const jsx = page.frameLocator('iframe[title="shadcn example: form-landing"]')
	await expect(jsx.getByLabel('Project name')).toBeVisible()
	await page.getByRole('button', { name: 'JSON schema' }).click()
	await page.locator('iframe[title="shadcn example: form-landing-schema"]').scrollIntoViewIfNeeded()
	const schema = page.frameLocator('iframe[title="shadcn example: form-landing-schema"]')
	await expect(schema.getByLabel('Project name')).toBeVisible()
	await expect(schema.getByLabel('Team members')).toBeVisible()
	await expect(page.locator('pre').filter({ hasText: '"options"' })).toContainText('Business')
})

test('landing examples use a readable dark surface', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('theme', 'dark')
	})
	await page.goto('/')
	const grid = page.frameLocator('iframe[title="shadcn example: landing-grid"]')
	await expect(grid.getByText('NVDA')).toBeVisible()
	await expect(grid.locator('html')).toHaveCSS('background-color', 'rgb(9, 9, 9)')

	await page.locator('iframe[title="shadcn example: form-landing"]').scrollIntoViewIfNeeded()
	const form = page.frameLocator('iframe[title="shadcn example: form-landing"]')
	await expect(form.getByLabel('Project name')).toBeVisible()
	await expect(form.locator('html')).toHaveCSS('background-color', 'rgb(9, 9, 9)')
})

for (const theme of ['light', 'dark']) {
	test(`the ${theme} landing, grid and docs share the brand palette`, async ({ page }) => {
		await page.addInitScript((theme) => {
			localStorage.setItem('theme', theme)
		}, theme)
		await page.goto('/')
		const cta = page.getByRole('link', { name: 'Get started', exact: true }).first()
		await expect(cta).toHaveCSS('background-color', 'rgb(255, 96, 0)')
		await expect(cta).toHaveCSS('color', 'rgb(9, 9, 9)')
		const grid = page.frameLocator('iframe[title="shadcn example: landing-grid"]')
		await expect(grid.locator('tbody polyline').first()).toHaveCSS('stroke', 'rgb(255, 96, 0)')
		await cta.click()
		const active = page.locator('#nd-sidebar').getByRole('link', { name: 'Getting Started', exact: true })
		await expect(active).toHaveCSS('color', theme === 'light' ? 'rgb(191, 64, 0)' : 'rgb(255, 132, 56)')
	})
}

test('landing and documentation share heading and body fonts on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 })
	for (const path of ['/', '/docs/data-grid/getting-started']) {
		await page.goto(path)
		const title = page.getByRole('heading', { level: 1 }).first()
		await expect(title).toHaveCSS('font-family', /Figtree/)
		await expect(page.locator('body')).toHaveCSS('font-family', /Inter/)
		await page.evaluate(async () => {
			await document.fonts.ready
		})
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
	}
})

test('grid and form previews share responsive spacing, corners and elevation', async ({ page }) => {
	await page.goto('/')
	const panels = page.locator('.surface-panel')
	await expect(panels).toHaveCount(2)
	for (const width of [390, 1440]) {
		await page.setViewportSize({ width, height: 900 })
		const [grid, form] = await panels.evaluateAll((elements) =>
			elements.map((element) => {
				const style = getComputedStyle(element)
				const { x, width } = element.getBoundingClientRect()
				return { x, width, radius: style.borderRadius, shadow: style.boxShadow }
			}),
		)
		expect(grid).toEqual(form)
		expect(grid?.radius).not.toBe('0px')
		expect(grid?.shadow).not.toBe('none')
		expect(grid?.x).toBeGreaterThan(0)
	}
})
