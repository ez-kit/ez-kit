'use client'

import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import type { ExampleFile } from '@/components/example-file'

const COLLAPSED_HEIGHT_PX = 100
const COPY_FEEDBACK_MS = 2000
const FALLBACK_EXPANDED_PX = 4000
/**
 * fumadocs' own code viewport (`DynamicCodeBlock` → `Pre`) renders with the class below and
 * caps itself at 600px with its own internal scrollbar, regardless of how tall its content
 * really is. This panel already owns clipping (`COLLAPSED_HEIGHT_PX` / "Show all"), so a second,
 * independent 600px cap inside it both breaks the height we measure — `contentRef.scrollHeight`
 * reports the viewport's *clamped* rendered box, not its true content height — and leaves a
 * confusing nested scrollbar even once "Show all" is showing the "Hide" label. We neutralize the
 * viewport's own clamp before measuring, so this panel's collapse/expand is the only one in play.
 */
const FUMADOCS_VIEWPORT_SELECTOR = '.fd-scroll-container'

export type SourcePanelProps = {
	/** Entry file first; a single file renders without a tab bar. */
	files: readonly ExampleFile[]
}

export function SourcePanel({ files }: SourcePanelProps) {
	const first = files[0]
	const [activePath, setActivePath] = useState(first?.path ?? '')
	const active = files.find((file) => file.path === activePath) ?? first

	const contentRef = useRef<HTMLDivElement>(null)
	const [fullHeight, setFullHeight] = useState<number | null>(null)
	const [expanded, setExpanded] = useState(false)
	const [copied, setCopied] = useState(false)

	const code = active?.source ?? ''

	useEffect(() => {
		const el = contentRef.current

		if (!el) {
			return
		}

		const measure = () => {
			const viewport = el.querySelector<HTMLElement>(FUMADOCS_VIEWPORT_SELECTOR)

			if (viewport) {
				viewport.style.maxHeight = 'none'
				viewport.style.overflow = 'visible'
			}

			setFullHeight(el.scrollHeight)
		}

		measure()

		if (typeof ResizeObserver === 'undefined') {
			return
		}

		const observer = new ResizeObserver(measure)

		observer.observe(el)

		return () => {
			observer.disconnect()
		}
	}, [code])

	useEffect(() => {
		if (!copied) {
			return
		}

		const timer = window.setTimeout(() => {
			setCopied(false)
		}, COPY_FEEDBACK_MS)

		return () => {
			window.clearTimeout(timer)
		}
	}, [copied])

	const handleCopy = useCallback(async () => {
		try {
			await navigator.clipboard.writeText(code)
			setCopied(true)
		} catch {
			setCopied(false)
		}
	}, [code])

	const handleToggle = useCallback(() => {
		setExpanded((value) => !value)
	}, [])

	if (!active) return null

	const overflowing = fullHeight !== null && fullHeight > COLLAPSED_HEIGHT_PX
	const showControls = overflowing
	const collapsedNow = showControls && !expanded
	const maxHeight = expanded
		? fullHeight !== null
			? `${String(fullHeight)}px`
			: `${String(FALLBACK_EXPANDED_PX)}px`
		: `${String(COLLAPSED_HEIGHT_PX)}px`

	const body = (
		<div className='relative'>
			<div
				className='overflow-hidden transition-[max-height] duration-200 ease-out'
				style={{ maxHeight }}
			>
				<div ref={contentRef}>
					<DynamicCodeBlock
						codeblock={{ allowCopy: false, className: 'my-0 rounded-none border-none bg-transparent shadow-none' }}
						lang={active.language}
						code={code.trimEnd()}
					/>
				</div>
				{collapsedNow ? (
					<div
						aria-hidden='true'
						className='pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-muted to-transparent'
					/>
				) : null}
			</div>
			{showControls ? (
				<button
					type='button'
					onClick={handleToggle}
					aria-expanded={expanded}
					className='mx-auto block rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring aria-expanded:mt-2 aria-[expanded=false]:absolute aria-[expanded=false]:bottom-2 aria-[expanded=false]:inset-x-0 aria-[expanded=false]:w-fit'
				>
					{expanded ? 'Hide' : 'Show all'}
				</button>
			) : null}
		</div>
	)

	return (
		<div className='relative overflow-hidden text-sm'>
			<button
				type='button'
				onClick={() => {
					void handleCopy()
				}}
				aria-live='polite'
				className='absolute right-1 top-1 z-20 grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring'
			>
				{copied ? (
					<CheckIcon
						className='size-4'
						aria-hidden='true'
					/>
				) : (
					<CopyIcon
						className='size-4'
						aria-hidden='true'
					/>
				)}
				<span className='sr-only'>{copied ? 'Copied' : 'Copy'}</span>
			</button>
			{files.length > 1 ? (
				<Tabs
					value={active.path}
					onValueChange={setActivePath}
					className='gap-0'
				>
					<TabsList
						variant='line'
						aria-label='Example files'
						className='h-auto w-auto justify-start overflow-x-auto rounded-none border-b border-border px-2 py-1 mr-10'
					>
						{files.map((file) => (
							<TabsTrigger
								key={file.path}
								value={file.path}
								title={file.path}
								className='flex-none rounded-md px-2 py-1 text-xs'
							>
								{file.name}
							</TabsTrigger>
						))}
					</TabsList>
					<TabsContent value={active.path}>{body}</TabsContent>
				</Tabs>
			) : (
				body
			)}
		</div>
	)
}
