import { chromium } from '@playwright/test'

const baseURL = process.argv[2] ?? 'http://localhost:3000'
const executablePath = process.env.GRID_BENCH_CHROMIUM
const browser = await chromium.launch({
	...(executablePath ? { executablePath } : {}),
	args: ['--enable-precise-memory-info'],
})

const fixtures = [
	{ rows: 20, columns: 20, mode: 'off' },
	{ rows: 20, columns: 1000, mode: 'columns' },
	{ rows: 10_000, columns: 20, mode: 'rows' },
	{ rows: 10_000, columns: 1000, mode: 'both' },
	{ rows: 100_000, columns: 100, mode: 'both' },
].filter(
	({ rows, columns }) => !process.env.GRID_BENCH_FIXTURE || `${rows}x${columns}` === process.env.GRID_BENCH_FIXTURE,
)

const kits = ['shadcn', 'heroui'].filter((kit) => !process.env.GRID_BENCH_KIT || kit === process.env.GRID_BENCH_KIT)
const cellSelector = '[data-slot="tbody"] [data-row-id] [data-slot="td"]'
const traceTimeoutMs = 180_000

function percentile(values, proportion) {
	const sorted = [...values].sort((a, b) => a - b)
	return sorted[Math.ceil(sorted.length * proportion) - 1]
}

async function run(kit, fixture) {
	const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1, locale: 'en-US' })
	const errors = []
	let timeout
	page.on('pageerror', (error) => errors.push(error.message))
	try {
		await page.addInitScript((selector) => {
			window.gridMetrics = { rowIds: 0, accessorCalls: 0, rendererCalls: 0 }
			window.gridMounted = new Promise((resolve) => {
				const observer = new MutationObserver(() => {
					if (document.querySelector(selector)?.textContent.trim() !== 'r0:c0') return
					observer.disconnect()
					void document.fonts.ready.then(() =>
						requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
					)
				})
				observer.observe(document, { subtree: true, childList: true })
			})
		}, cellSelector)
		const url = new URL(`/examples/${kit}/virtualized-columns`, baseURL)
		url.search = new URLSearchParams({ ...fixture, pins: 'off', theme: 'light' }).toString()
		await page.goto(url.href, { waitUntil: 'domcontentloaded' })
		await page.locator(cellSelector).first().waitFor({ timeout: 60_000 })
		// A shorter trace bounds how many upstream row/cell models the base grid retains.
		// Each build uses the same positions and number of samples for a given fixture.
		const steps = fixture.rows >= 10_000 && fixture.columns >= 100 ? 4 : 20
		const trace = page.evaluate(
			async ({ selector, steps }) => {
				const mountMs = await window.gridMounted
				const mountCounters = { ...window.gridMetrics }
				const port = document.querySelector('[data-scrollport~="x"]')
				if (!(port instanceof HTMLElement)) throw new Error('The grid did not register a horizontal scrollport')
				const maxX = port.scrollWidth - port.clientWidth
				const maxY = port.scrollHeight - port.clientHeight
				let peakCells = document.querySelectorAll(selector).length
				const frameIntervals = []
				let previous = await new Promise(requestAnimationFrame)
				const positions = Array.from(
					{ length: steps * 2 + 1 },
					(_, index) => (index <= steps ? index : steps * 2 - index) / steps,
				)
				for (const position of positions) {
					port.scrollTo({ left: maxX * position, top: maxY * position, behavior: 'instant' })
					const now = await new Promise(requestAnimationFrame)
					frameIntervals.push(now - previous)
					previous = now
					peakCells = Math.max(peakCells, document.querySelectorAll(selector).length)
				}
				return {
					mountMs,
					frameIntervals,
					peakCells,
					mountCounters,
					traceCounters: { ...window.gridMetrics },
					heapMiB: performance.memory ? performance.memory.usedJSHeapSize / 1024 ** 2 : null,
				}
			},
			{ selector: cellSelector, steps },
		)
		const result = await Promise.race([
			trace,
			new Promise((_, reject) => {
				timeout = setTimeout(() => reject(new Error(`Scroll trace exceeded ${traceTimeoutMs} ms`)), traceTimeoutMs)
			}),
		])
		if (errors.length) throw new Error(errors.join('\n'))
		const { frameIntervals, ...metrics } = result
		return { ...metrics, p95FrameMs: percentile(frameIntervals, 0.95) }
	} finally {
		clearTimeout(timeout)
		await page.close()
	}
}

try {
	console.log(JSON.stringify({ browser: browser.version(), baseURL }))
	for (const kit of kits) {
		for (const fixture of fixtures) {
			const samples = []
			try {
				await run(kit, fixture)
				for (let index = 0; index < 5; index++) samples.push(await run(kit, fixture))
			} catch (error) {
				console.error(JSON.stringify({ kit, ...fixture, error: String(error), completedSamples: samples.length }))
				process.exitCode = 1
				continue
			}
			console.log(
				JSON.stringify({
					kit,
					...fixture,
					medianMountMs: percentile(
						samples.map((sample) => sample.mountMs),
						0.5,
					),
					medianP95FrameMs: percentile(
						samples.map((sample) => sample.p95FrameMs),
						0.5,
					),
					peakCells: Math.max(...samples.map((sample) => sample.peakCells)),
					samples,
				}),
			)
		}
	}
} finally {
	await browser.close()
}
