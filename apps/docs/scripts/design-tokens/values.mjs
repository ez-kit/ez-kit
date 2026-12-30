const colorNames = new Set(
	`aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(
		/\s+/,
	),
)

const paletteFamilies =
	'slate gray zinc neutral stone red orange amber yellow lime green emerald teal cyan sky blue indigo violet purple fuchsia pink rose'.split(
		' ',
	)
const paletteClass = new RegExp(`^(?:black|white|(?:${paletteFamilies.join('|')})-\\d{2,3})(?:\\/.+)?$`, 'i')
const accessibilityColors = new Set(['canvas', 'canvastext'])
const colorUtilities =
	/^(?:bg|text|border(?:-[trblxyse])?|divide|ring(?:-offset)?|outline|decoration|fill|stroke|caret|accent|placeholder|from|via|to|shadow)-/i
const arbitraryValue = /\[(.*)\]/
const literalColorFunction =
	/(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\s*\()/i
const namedColorPattern = new RegExp(
	`(^|[^\\w-])(?!(?:transparent|inherit|initial|unset|revert|currentcolor|canvas|canvastext)(?=$|[^\\w-]))(?:${[...colorNames].join('|')})(?=$|[^\\w-])`,
	'i',
)
const unitLength = /(?:^|[^\w.-])(?:-?\d*\.?\d+)(?:px|rem|em|ch|ex|lh|rlh|vw|vh|vmin|vmax|svw|svh|dvw|dvh|%)(?![\w-])/i
const numericLiteral = /(?:^|[\s,(])(?:-?\d*\.?\d+)(?:\s|$|[,;)])/i
const harmlessValue =
	/^(?:0|auto|none|normal|inherit|initial|unset|revert|revert-layer|currentColor|transparent|solid|dashed|dotted|canvas|canvastext)$/i

function stripFunctionCalls(value, names) {
	const functionPattern = new RegExp(`\\b(?:${names.join('|')})\\s*\\(`, 'gi')
	let result = ''
	let cursor = 0
	let match
	while ((match = functionPattern.exec(value))) {
		let depth = 1
		let end = functionPattern.lastIndex
		for (; end < value.length && depth > 0; end += 1) {
			if (value[end] === '(') depth += 1
			else if (value[end] === ')') depth -= 1
		}
		if (depth !== 0) continue
		result += `${value.slice(cursor, match.index)} `
		cursor = end
		functionPattern.lastIndex = end
	}
	return result + value.slice(cursor)
}

function hasNamedColor(value) {
	const candidate = stripFunctionCalls(value, ['var', 'url'])
	return namedColorPattern.test(candidate)
}

function hasLiteralColor(value) {
	return literalColorFunction.test(value) || hasNamedColor(value)
}

function colorClassIssue(base) {
	if (!colorUtilities.test(base)) return false
	const value = base.replace(
		/^(?:bg|text|border(?:-[trblxyse])?|divide|ring(?:-offset)?|outline|decoration|fill|stroke|caret|accent|placeholder|from|via|to|shadow)-/i,
		'',
	)
	if (accessibilityColors.has(value.toLowerCase())) return false
	if (paletteClass.test(value)) return true

	const match = value.match(arbitraryValue)
	if (!match) return false
	const arbitrary = match[1].replaceAll('_', ' ')
	if (/^(?:color:)?var\(/i.test(arbitrary)) return false
	if (accessibilityColors.has(arbitrary.toLowerCase())) return false
	return hasLiteralColor(arbitrary)
}

function arbitraryVisualIssue(base) {
	const match = base.match(arbitraryValue)
	if (!match) return false
	const value = match[1].replaceAll('_', ' ')
	if (accessibilityColors.has(value.toLowerCase())) return false
	if (/^(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy])-/i.test(base)) return hasRawLength(value)
	if (/^rounded(?:-.+)?$/i.test(base)) return !harmlessValue.test(value.trim()) && !hasTokenReference(value)
	if (/^(?:text|font|tracking|leading)-\[/i.test(base))
		return !harmlessValue.test(value.trim()) && !hasTokenReference(value)
	if (/^shadow-\[/i.test(base)) return hasRawLength(value) || hasLiteralColor(value)
	return false
}

function hasRawLength(value) {
	const candidate = stripFunctionCalls(value, ['var'])
	const lengths = [
		...candidate.matchAll(
			/(?:^|[^\w.-])(-?\d*\.?\d+)(px|rem|em|ch|ex|lh|rlh|vw|vh|vmin|vmax|svw|svh|dvw|dvh|%)(?![\w-])/gi,
		),
	]
	return lengths.some(
		([, amount, unit]) => Number(amount) !== 0 && !(Number(amount) === 1 && unit?.toLowerCase() === 'px'),
	)
}

function splitVariantClass(token) {
	let depth = 0
	let lastColon = -1
	for (let index = 0; index < token.length; index += 1) {
		const character = token[index]
		if (character === '[') depth += 1
		else if (character === ']') depth = Math.max(0, depth - 1)
		else if (character === ':' && depth === 0) lastColon = index
	}
	return lastColon === -1 ? token : token.slice(lastColon + 1)
}

function classMessage(token, kind) {
	if (kind === 'raw color') {
		return `Avoid raw color utility “${token}”; use a semantic utility such as “text-link”, “bg-primary”, or “border-border”.`
	}
	return `Avoid arbitrary visual utility “${token}”; use a scale utility such as “p-4”, “rounded-xl”, or “shadow-lg”, or a CSS variable token.`
}

export function checkClasses(text) {
	const messages = []
	const seen = new Set()
	for (const token of text.split(/\s+/).filter(Boolean)) {
		const base = splitVariantClass(token).replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
		const arbitraryProperty = base.match(/^\[([a-z-]+):(.+)\]$/i)
		if (arbitraryProperty) {
			const [, property, value] = arbitraryProperty
			if (property.startsWith('--')) continue
			if (checkValue(property, value.replaceAll('_', ' ')).length > 0) {
				messages.push(
					`Avoid arbitrary utility “${token}”; use the matching semantic design token or an existing scale utility.`,
				)
			}
			continue
		}
		let kind
		if (colorClassIssue(base)) kind = 'raw color'
		else if (hasLiteralColor(base.match(arbitraryValue)?.[1] ?? '')) kind = 'raw color'
		else if (arbitraryVisualIssue(base)) kind = 'arbitrary visual value'
		if (!kind || seen.has(token)) continue
		seen.add(token)
		messages.push(classMessage(token, kind))
	}
	return messages
}

export function propertyKind(propertyName) {
	const property = propertyName.trim().toLowerCase()
	if (!property) return 'literal'
	if (
		/^(?:color|background|background-color|background-image|border(?:-(?:top|right|bottom|left|inline-start|inline-end))?-color|outline-color|text-decoration-color|fill|stroke|stop-color|flood-color|lighting-color|caret-color|accent-color)$/i.test(
			property,
		)
	) {
		return 'color'
	}
	if (/^(?:box-shadow|text-shadow)$/i.test(property)) return 'shadow'
	if (/^(?:padding(?:-.+)?|margin(?:-.+)?|gap|row-gap|column-gap)$/i.test(property)) return 'spacing'
	if (
		/^(?:font|font-size|font-family|font-weight|font-stretch|font-style|line-height|letter-spacing|word-spacing)$/i.test(
			property,
		)
	) {
		return 'typography'
	}
	if (/^(?:border-radius|border-[a-z-]+-radius)$/i.test(property)) return 'radius'
	if (
		/^(?:border(?:-[a-z-]+)?-width|border(?:-(?:top|right|bottom|left|inline-start|inline-end))?|outline-width|outline-offset|outline)$/i.test(
			property,
		)
	)
		return 'border'
	return 'ignore'
}

function hasTokenReference(value) {
	return /var\(/i.test(value)
}

function hasOnlyStructuralLengths(value) {
	const lengths = [
		...value.matchAll(
			/(?:^|[^\w.-])(-?\d*\.?\d+)(px|rem|em|ch|ex|lh|rlh|vw|vh|vmin|vmax|svw|svh|dvw|dvh|%)?(?=$|[^\w-])/gi,
		),
	]
	return (
		lengths.length > 0 &&
		lengths.every(([, amount, unit]) => Number(amount) === 0 || (Number(amount) === 1 && unit?.toLowerCase() === 'px'))
	)
}

function valueHasRawVisual(value, kind) {
	if (kind === 'literal') return literalColorFunction.test(value)
	if (kind === 'color') return hasLiteralColor(value)
	if (kind === 'border') {
		if (hasLiteralColor(value)) return true
		const lengths = [...value.matchAll(/(?:^|\s)(-?\d*\.?\d+)(px|rem|em|%)?(?=\s|$)/gi)]
		return lengths.some(
			([, amount, unit]) => Number(amount) !== 0 && !(Number(amount) === 1 && unit?.toLowerCase() === 'px'),
		)
	}
	if (kind === 'spacing') {
		if (hasTokenReference(value)) return hasRawLength(value)
		if (hasOnlyStructuralLengths(value)) return false
		if (harmlessValue.test(value.trim())) return false
		return unitLength.test(value) || numericLiteral.test(value)
	}
	if (kind === 'typography') {
		if (hasTokenReference(value)) return hasRawLength(value) || hasLiteralColor(value)
		return !/^(?:inherit|initial|unset|revert|revert-layer)$/i.test(value.trim())
	}
	if (kind === 'radius') {
		if (hasTokenReference(value)) return false
		return value.trim() !== '0' && value.trim() !== 'none'
	}
	if (kind === 'shadow') {
		if (hasLiteralColor(value)) return true
		if (hasTokenReference(value)) return hasRawLength(value)
		return value.trim() !== 'none' && value.trim() !== 'initial' && value.trim() !== 'inherit'
	}
	return false
}

export function checkValue(cssPropertyName, value) {
	const kind = propertyKind(cssPropertyName)
	if (!value.trim()) return []
	const rawColor = hasLiteralColor(value)
	if (kind === 'ignore' && !rawColor) return []
	if (kind !== 'ignore' && !valueHasRawVisual(value, kind)) return []
	const label = cssPropertyName.trim() || 'string constant'
	const recommendation =
		kind === 'spacing'
			? 'use a spacing scale or var(--spacing-*) token'
			: kind === 'typography'
				? 'use a type utility or font token'
				: kind === 'radius'
					? 'use a rounded scale or var(--radius-*) token'
					: kind === 'shadow'
						? 'use a shadow scale or var(--shadow-*) token'
						: 'use a semantic color token such as var(--primary) or var(--border)'
	return [`Avoid raw visual value “${value}” for “${label}”; ${recommendation}.`]
}
