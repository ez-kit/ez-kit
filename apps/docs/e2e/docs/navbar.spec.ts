import { expect, test } from '@playwright/test'

const packages = [
	{ name: 'Data Grid', href: '/docs/data-grid' },
	{ name: 'Form', href: '/docs/form' },
	{ name: 'Overlay', href: '/docs/overlay-react' },
	{ name: 'QC', href: '/docs/qc-react' },
	{ name: 'Query', href: '/docs/query-react' },
	{ name: 'Zu Store', href: '/docs/zu-store' },
	{ name: 'Va Store', href: '/docs/va-store' },
	{ name: 'TWC', href: '/docs/twc' },
] as const

test('package navigation is present on the landing page and documentation', async ({ page }) => {
	for (const path of ['/', '/docs/data-grid/getting-started']) {
		await page.goto(path)
		const header = page.locator('header').first()
		for (const item of packages) {
			await expect(header.getByRole('link', { name: item.name, exact: true })).toHaveAttribute('href', item.href)
			await expect(header.getByRole('link', { name: item.name, exact: true })).toBeVisible()
		}
		const releases = await header.getByRole('link', { name: 'Releases', exact: true }).boundingBox()
		const search = await header.locator('button[data-search-full]').boundingBox()
		if (!releases || !search) throw new Error('Releases or search is not visible')
		expect(releases.x + releases.width).toBeLessThan(search.x)
		if (path.startsWith('/docs')) {
			await expect(header.getByRole('link', { name: 'Data Grid', exact: true })).toHaveAttribute('data-active', 'true')
			await expect(page.locator('#nd-sidebar')).toBeVisible()
			await expect(page.locator('#nd-sidebar > div:first-child > button[aria-haspopup="dialog"]')).toBeHidden()
			const lastPackage = await header.getByRole('link', { name: 'TWC', exact: true }).boundingBox()
			if (!lastPackage) throw new Error('Package navigation is not visible')
			expect(lastPackage.x + lastPackage.width).toBeLessThan(releases.x)
		}
	}
})

test('package navigation remains available on mobile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto('/')
	await expect(page.getByRole('link', { name: 'Releases', exact: true })).toBeVisible()
	await page.getByRole('button', { name: 'Toggle Menu' }).click()
	await expect(page.getByRole('link', { name: 'Form', exact: true })).toBeVisible()

	await page.goto('/docs/data-grid/getting-started')
	await expect(page.getByRole('link', { name: 'Releases', exact: true })).toBeVisible()
	await page.locator('#nd-subnav').getByRole('button', { name: 'Open Sidebar' }).click()
	const sidebar = page.locator('#nd-sidebar-mobile')
	const switcher = sidebar.getByRole('combobox', { name: 'Documentation package' })
	await expect(switcher).toHaveText('Data Grid')
	await expect(sidebar.getByRole('link', { name: 'Data Grid', exact: true })).toHaveCount(1)
	await expect(sidebar.getByRole('link', { name: 'Getting Started', exact: true })).toBeVisible()
	await expect(sidebar.getByRole('link', { name: 'Form', exact: true })).toBeHidden()
	await expect(sidebar.locator('> div:first-child > button[aria-haspopup="dialog"]')).toBeHidden()
	await switcher.click()
	const packageList = page.getByRole('listbox')
	await expect(packageList.getByRole('option')).toHaveText(packages.map((item) => item.name))
	await expect(packageList.getByRole('option', { name: 'Data Grid' })).toHaveAttribute('aria-selected', 'true')
	await packageList.getByRole('option', { name: 'Form' }).click()
	await expect(page).toHaveURL(/\/docs\/form$/)
	await page.locator('#nd-subnav').getByRole('button', { name: 'Open Sidebar' }).click()
	await expect(switcher).toHaveText('Form')
	await expect(sidebar.getByRole('link').and(sidebar.locator('a[href="/docs/form"]'))).toHaveCount(1)
	await expect(sidebar.getByRole('link', { name: 'Basic concepts' })).toBeVisible()
})

test('wide docs header reaches the inset content edge', async ({ page }) => {
	await page.setViewportSize({ width: 1809, height: 900 })
	await page.goto('/docs/data-grid/features')
	const header = page.locator('#nd-subnav')
	const rightEdge = async () => {
		const box = await header.boundingBox()
		if (!box) throw new Error('Documentation header is not visible')
		return box.x + box.width
	}
	await expect.poll(rightEdge).toBeCloseTo(1797, 0)
	await header.getByRole('button', { name: 'Collapse Sidebar' }).click()
	await expect.poll(rightEdge).toBeCloseTo(1797, 0)
})

test('compact docs header switches packages directly from nested pages', async ({ page }) => {
	await page.goto('/docs/query-react/mutation-workflows')
	const header = page.locator('#nd-subnav')
	const switcher = header.getByRole('combobox', { name: 'Documentation package' })
	for (const width of [320, 390, 768, 1024, 1279]) {
		await page.setViewportSize({ width, height: 844 })
		await expect(switcher).toHaveText('Query')
		await expect(header.getByRole('link', { name: 'Query', exact: true })).toBeHidden()
		expect(await header.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
	}
	await switcher.click()
	await page.getByRole('option', { name: 'Overlay', exact: true }).click()
	await expect(page).toHaveURL(/\/docs\/overlay-react$/)
	await expect(switcher).toHaveText('Overlay')
	await page.setViewportSize({ width: 1280, height: 844 })
	await expect(switcher).toBeHidden()
	await expect(header.getByRole('link', { name: 'Overlay', exact: true })).toHaveAttribute('data-active', 'true')
})

test('one hover indicator follows package links and leaves the current package selected', async ({ page }) => {
	await page.goto('/docs/query-react/mutation-workflows')
	const header = page.locator('#nd-subnav')
	const indicator = header.locator('[data-navbar-highlight]')
	for (const name of ['Form', 'Overlay']) {
		const link = header.getByRole('link', { name, exact: true })
		await link.hover()
		await expect(indicator).toHaveCSS('opacity', '1')
		await expect
			.poll(async () => {
				const [item, surface] = await Promise.all([link.boundingBox(), indicator.boundingBox()])
				return item && surface ? Math.max(Math.abs(item.x - surface.x), Math.abs(item.width - surface.width)) : Infinity
			})
			.toBeLessThan(1)
	}
	await expect(header.getByRole('link', { name: 'Query', exact: true })).toHaveAttribute('data-active', 'true')
	await header.getByRole('link', { name: 'Releases', exact: true }).hover()
	await expect(indicator).toHaveCSS('opacity', '0')
})

test('package selection follows navigation and browser history independently of hover', async ({ page }) => {
	await page.goto('/docs/query-react/mutation-workflows')
	const header = page.locator('#nd-subnav')
	const selection = header.locator('[data-navbar-selection]')
	const query = header.getByRole('link', { name: 'Query', exact: true })
	const overlay = header.getByRole('link', { name: 'Overlay', exact: true })
	await expect(query.locator('[data-navbar-selection]')).toBeVisible()
	await overlay.hover()
	await expect(query.locator('[data-navbar-selection]')).toBeVisible()
	await overlay.click()
	await expect(overlay.locator('[data-navbar-selection]')).toBeVisible()
	await expect.poll(() => selection.boundingBox()).toEqual(await overlay.boundingBox())
	await page.goBack()
	await expect(query.locator('[data-navbar-selection]')).toBeVisible()
	await expect.poll(() => selection.boundingBox()).toEqual(await query.boundingBox())
})
