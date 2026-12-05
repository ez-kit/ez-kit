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

test('links an archived batch to the exact package version and its independent history', async ({ page }) => {
	await page.goto('/releases/288')
	const packageName = '@ez-kit/data-grid-react'
	const packagePath = '/docs/data-grid/releases/data-grid-react'
	const archivedVersion = '0.18.0'
	const packageLink = page.getByRole('article').getByRole('link', { name: packageName, exact: true })
	const groupNotes = await packageLink.locator('xpath=ancestor::section').locator('.prose').innerText()
	await expect(packageLink).toHaveAttribute('href', `${packagePath}/${archivedVersion}`)
	await packageLink.click()
	await expect(page).toHaveURL(new RegExp(`${packagePath}/${archivedVersion.replaceAll('.', '\\.')}$`))

	const notes = page.locator('#nd-page article')
	const history = page.getByRole('complementary', { name: 'Version history' })
	await expect(notes.getByRole('heading', { level: 1 })).toHaveText(packageName)
	await expect(notes.locator('.prose')).toHaveText(groupNotes)
	await expect(notes.getByRole('link', { name: 'View release' })).toHaveAttribute('href', '/releases/288')
	await expect(history.locator('[aria-current="page"]')).toHaveAttribute('href', `${packagePath}/${archivedVersion}`)
	const sidebar = page.locator('#nd-sidebar')
	await expect(sidebar.getByRole('link', { name: 'Getting Started', exact: true })).toBeVisible()
	await expect(sidebar.getByRole('link', { name: 'Releases', exact: true })).toHaveAttribute(
		'href',
		'/docs/data-grid/releases',
	)

	const latest = history.getByRole('link').first()
	await expect(latest).toHaveAttribute('href', packagePath)
	const latestVersion = await latest.locator('.font-mono').innerText()
	expect(latestVersion).not.toBe(archivedVersion)
	await latest.click()
	await expect(page).toHaveURL(new RegExp(`${packagePath}$`))
	await expect(notes.getByText(latestVersion, { exact: true })).toBeVisible()
	await expect(latest).toHaveAttribute('aria-current', 'page')
	await page.goto(`/releases/packages/data-grid-react/${archivedVersion}`)
	await expect(page).toHaveURL(new RegExp(`${packagePath}/${archivedVersion.replaceAll('.', '\\.')}$`))

	const missing = await page.goto(`${packagePath}/999.0.0`)
	expect(missing?.status()).toBe(404)
})

test('opens releases from the sidebar of each documentation section', async ({ page }) => {
	await page.setViewportSize({ width: 1270, height: 900 })
	for (const section of ['data-grid', 'form', 'qc-react', 'query-react', 'zu-store', 'va-store', 'twc']) {
		const sectionPath = `/docs/${section}`
		await page.goto(sectionPath)
		const releases = page.locator('#nd-sidebar').getByRole('link', { name: 'Releases', exact: true })
		await expect(releases).toHaveAttribute('href', `${sectionPath}/releases`)
		await releases.click()
		await expect(page).toHaveURL(new RegExp(`${sectionPath}/releases$`))
		await expect(releases).toHaveAttribute('data-active', 'true')
		await expect(page.locator('#nd-page').getByRole('heading', { level: 1 })).toBeVisible()
	}

	await page.goto('/docs/data-grid/getting-started')
	await page.setViewportSize({ width: 390, height: 844 })
	await page.locator('#nd-subnav').getByRole('button', { name: 'Open Sidebar' }).click()
	const mobileReleases = page.locator('#nd-sidebar-mobile').getByRole('link', { name: 'Releases', exact: true })
	await expect(mobileReleases).toHaveAttribute('href', '/docs/data-grid/releases')
	await mobileReleases.click()
	await expect(page).toHaveURL(/\/docs\/data-grid\/releases$/)
})
