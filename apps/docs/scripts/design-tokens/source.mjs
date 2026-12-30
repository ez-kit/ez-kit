import ts from 'typescript'

import { checkClasses, checkValue, propertyKind } from './values.mjs'

const COLOR_LITERAL = /^(?:#[\da-f]{3,8}|(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\s*\()/i
const COLOR_NAME = /(?:color|colour|fill|stroke)$/i
const MOTION_PROP = /^(?:animate|exit|initial|layout|transition|viewport|whileHover|whileInView|whileTap)$/

const nameOf = (node) => (ts.isIdentifier(node) || ts.isStringLiteral(node) ? node.text : undefined)
const kebab = (value) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

function propertyFor(node) {
	let property
	for (let current = node.parent; current; current = current.parent) {
		if (ts.isPropertyAssignment(current)) {
			const name = nameOf(current.name)
			if (MOTION_PROP.test(name)) return undefined
			property ??= name === 'stopColor' ? 'color' : name
		}
		if (ts.isJsxAttribute(current)) {
			const name = current.name.getText()
			if (MOTION_PROP.test(name)) return undefined
			if (name === 'stopColor') return 'color'
			if (['color', 'fill', 'stroke'].includes(name)) return name
		}
		if (ts.isCallExpression(current)) {
			const called =
				nameOf(current.expression) ??
				(ts.isPropertyAccessExpression(current.expression) ? current.expression.name.text : '')
			if (/^use(?:InView|Scroll|Spring|MotionValue)$/.test(called)) return undefined
		}
		if (ts.isVariableDeclaration(current)) {
			const name = nameOf(current.name)
			return property ?? (name && COLOR_NAME.test(name) ? 'color' : undefined)
		}
	}
	return property
}

function isReference(node, text) {
	if (/url\(\s*['"]?#/i.test(text)) return true
	for (let current = node.parent; current; current = current.parent) {
		if (ts.isJsxAttribute(current)) return ['href', 'xlink:href'].includes(current.name.getText())
		if (ts.isPropertyAssignment(current)) return ['href', 'xlinkHref'].includes(nameOf(current.name))
		if (ts.isVariableDeclaration(current)) return ['href', 'xlinkHref'].includes(nameOf(current.name))
		if (ts.isJsxOpeningElement(current) || ts.isJsxSelfClosingElement(current)) return false
	}
	return false
}

function classText(text) {
	return text.replace(/\[(?:[^\[\]]|\[[^\[\]]*\])*\]/g, (selector) =>
		/\b(?:stroke|fill)\s*=\s*(['"])[^'"]*\1/i.test(selector) ? ' ' : selector,
	)
}

/** Return design-token findings from JavaScript and TypeScript source. */
export function checkSource(file, source) {
	const extension = file.slice(file.lastIndexOf('.')).toLowerCase()
	const scriptKind = extension.endsWith('x')
		? ts.ScriptKind.TSX
		: ['.js', '.mjs', '.cjs'].includes(extension)
			? ts.ScriptKind.JS
			: ts.ScriptKind.TS
	const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind)
	const findings = []

	function add(node, text, message, lineOffset = 0) {
		const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + lineOffset + 1
		findings.push({ line, message: `${text.replace(/\s+/g, ' ').trim().slice(0, 72)}: ${message}` })
	}

	function inspect(node, text) {
		for (const [lineOffset, lineText] of text.split('\n').entries()) {
			for (const message of checkClasses(classText(lineText))) add(node, lineText, message, lineOffset)
		}
		if (isReference(node, text)) return
		const property = propertyFor(node)
		const kind = property ? propertyKind(kebab(property)) : 'ignore'
		const messages = kind !== 'ignore' && kind !== 'literal' ? checkValue(kebab(property), text) : []
		for (const message of messages) add(node, text, message)
		if (!messages.length && COLOR_LITERAL.test(text))
			for (const message of checkValue('color', text)) add(node, text, message)
	}

	function visit(node) {
		if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) inspect(node, node.text)
		else if (ts.isTemplateExpression(node)) {
			inspect(node.head, node.head.text)
			for (const span of node.templateSpans) inspect(span.literal, span.literal.text)
		} else if (ts.isNumericLiteral(node) && propertyFor(node)) inspect(node, node.getText(ast))
		ts.forEachChild(node, visit)
	}

	visit(ast)
	return findings
}
