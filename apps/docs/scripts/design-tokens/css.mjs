import postcss from 'postcss'

import { checkClasses, checkValue } from './values.mjs'

/** @param {string} file @param {string} source */
export function checkCss(file, source) {
	/** @type {{ line: number, message: string }[]} */
	const errors = []

	let root
	try {
		root = postcss.parse(source, { from: file })
	} catch (error) {
		const line = typeof error?.line === 'number' ? error.line : 1
		return [{ line, message: `CSS could not be parsed: ${error.message}` }]
	}

	root.walkDecls((declaration) => {
		const property = declaration.prop.startsWith('--') ? '' : declaration.prop
		for (const message of checkValue(property, declaration.value)) {
			errors.push({ line: declaration.source?.start.line ?? 1, message })
		}
	})

	root.walkAtRules('apply', (rule) => {
		for (const message of checkClasses(rule.params)) {
			errors.push({ line: rule.source?.start.line ?? 1, message })
		}
	})

	return errors
}
