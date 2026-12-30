import { describe, expect, test } from 'vitest'

type Finding = { line: number; message: string }
type CssModule = { checkCss: (file: string, source: string) => Finding[] }
type SourceModule = { checkSource: (file: string, source: string) => Finding[] }

function importModule(modulePath: string): Promise<unknown> {
	return import(modulePath)
}

const { checkCss } = (await importModule('../scripts/design-tokens/css.mjs')) as CssModule
const { checkSource } = (await importModule('../scripts/design-tokens/source.mjs')) as SourceModule

describe('checkCss', () => {
	test('accepts semantic declarations, design-system utilities, and structural SVG paint', () => {
		const findings = checkCss(
			'components/card.module.css',
			`:root { --brand: var(--brand-color); }
.card {
  color: var(--foreground);
  padding: 0;
  border-radius: 0;
  box-shadow: var(--shadow);
  font-family: var(--font-body);
  stroke: currentColor;
  fill: none;
  @apply p-4 gap-4 rounded-xl text-sm font-semibold shadow-lg bg-primary;
}`,
		)

		expect(findings).toEqual([])
	})

	test('reports raw CSS colors and visual measurements with declaration and apply lines', () => {
		const findings = checkCss(
			'components/card.module.css',
			`:root { --brand: #123456; }
.card {
  color: #123456;
  gap: 18px;
  border-radius: 13px;
  font-size: 15px;
  box-shadow: 0 5px 12px #000;
}
.card { @apply text-red-500 p-[13px] rounded-[13px] shadow-[0_5px_12px_#000]; }`,
		)

		expect(findings.map(({ line }) => line)).toEqual([1, 3, 4, 5, 6, 7, 9, 9, 9, 9])
		expect(findings.map(({ message }) => message).join('\n')).toContain('raw visual value')
		expect(findings.map(({ message }) => message).join('\n')).toContain('raw color')
	})

	test('reports an actionable parser error for invalid CSS', () => {
		const findings = checkCss('app/broken.css', '.broken { color: red;')

		expect(findings).toHaveLength(1)
		expect(findings[0]).toMatchObject({ line: 1 })
		expect(findings[0]?.message).toContain('CSS could not be parsed')
	})

	test.each([
		['font family literal', 'font-family: Arial;'],
		['shadow coordinates with token color', 'box-shadow: 0 5px 12px var(--shadow-color);'],
	])('rejects %s', (_label, declaration) => {
		expect(checkCss('components/inline-style.module.css', `.card { ${declaration} }`)).not.toEqual([])
	})
})

describe('checkSource', () => {
	test('accepts scale utilities, semantic variants, comments, prose, SVG geometry, and token inline styles', () => {
		const source = `
import { cva } from 'class-variance-authority'

// className="text-red-500 p-[13px]"
const button = cva('flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold shadow-lg', {
  variants: { tone: { default: 'text-primary-foreground', quiet: 'bg-muted text-muted-foreground' } },
})
const info = { title: 'Orange', label: 'Red' }
export function Card() {
  return <section className={cn(button({ tone: 'default' }), 'text-[CanvasText] rounded-[inherit]')} style={{ padding: 'var(--spacing)', borderRadius: 'var(--radius)' }}>
    text-red-500
    <svg viewBox="0 0 8 8" stroke="currentColor" fill="none"><path d="M0 0h8" /></svg>
  </section>
}
`

		expect(checkSource('components/card.tsx', source)).toEqual([])
	})

	test('checks class templates, cn/cva variants, inline styles, and CSS-named values', () => {
		const source = `
const button = cva('bg-violet-500!', { variants: { intent: { danger: 'text-red-500' } } })
const classes = cn(
  \`border-t-blue-400 \${active ? 'bg-[rebeccapurple]' : 'p-[13px]'} gap-[18px] text-[15px] font-[625] tracking-[0.03em] leading-[1.4] rounded-[13px] shadow-[0_5px_12px_#000]\`,
)
export const Card = () => <div className={classes} style={{ color: '#123456', padding: '13px', borderRadius: '13px', fontSize: '15px' }} />
export const Brand = () => <div style={{ '--brand': '#123456' }} />
`
		const findings = checkSource('components/card.tsx', source)
		const messages = findings.map(({ message }) => message).join('\n')

		expect(messages).toContain('raw color')
		expect(messages).toContain('gap-[18px]')
		expect(messages).toContain('raw visual value')
		expect(findings.every(({ line }) => line >= 2 && line <= 8)).toBe(true)
	})

	test.each([
		['numeric inline padding', `<div style={{ padding: 4 }} />`],
		['numeric inline border radius', `<div style={{ borderRadius: 8 }} />`],
		['literal inline font family', `<div style={{ fontFamily: 'Arial' }} />`],
		['literal shadow coordinates with token color', `<div style={{ boxShadow: '0 5px 12px var(--shadow-color)' }} />`],
	])('rejects %s', (_label, source) => {
		expect(checkSource('components/inline-style.tsx', source)).not.toEqual([])
	})

	test('rejects arbitrary CSS properties inside variants', () => {
		expect(checkSource('components/arbitrary-property.tsx', `const className = 'hover:[padding:13px]'`)).not.toEqual([])
	})

	test('does not inspect comments or JSX prose as classes', () => {
		const source = `
// These examples are intentionally mentioned in a comment: text-red-500 p-[13px]
/* Nor should this: text-blue-500 rounded-[13px] */
export function Note() {
  return <p>text-red-500 p-[13px] are examples</p>
}
`

		expect(checkSource('components/note.tsx', source)).toEqual([])
	})

	test.each(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts'])(
		'inspects JavaScript and TypeScript %s files',
		(extension) => {
			expect(checkSource(`components/fixture${extension}`, `const className = 'text-red-500'`)).not.toEqual([])
		},
	)
})
