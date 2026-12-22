'use client'

import { OverlayProvider, useOverlay } from '@ez-kit/overlay-react'
import { createContext, useContext, useRef, useState } from 'react'

import type { OverlaySession, OverlayProps } from '@ez-kit/overlay-react'
import type { ComponentType, ReactNode } from 'react'

type ShellProps = { title: ReactNode; description?: ReactNode; children: ReactNode }
type Shells = {
	Modal: ComponentType<ShellProps>
	Sheet: ComponentType<ShellProps>
	Alert: ComponentType<ShellProps>
	Drawer?: ComponentType<ShellProps>
}
type EditProps = {
	name: string
	sheet: boolean
	removeOpener: () => void
	dispose: () => void
}
const ShellContext = createContext<Shells | null>(null)

function useShells() {
	const shells = useContext(ShellContext)
	if (!shells) throw new Error('Missing overlay example shells')
	return shells
}

function Editor({ name, sheet, removeOpener, dispose, overlay }: OverlayProps<EditProps, string>) {
	const { Modal, Sheet } = useShells()
	const Shell = sheet ? Sheet : Modal
	const manager = useOverlay()
	const [draft, setDraft] = useState(name)

	function showConfirmation() {
		const confirmation = manager.open<Record<string, never>, boolean>(({ overlay: controls }) => (
			<Modal
				title='Reset name?'
				description='Replace the draft with the original name.'
			>
				<button
					type='button'
					onClick={() => {
						controls.resolve(true)
					}}
				>
					Reset
				</button>
				<button
					type='button'
					onClick={() => {
						controls.close('cancel')
					}}
				>
					Keep editing
				</button>
				<button
					type='button'
					onClick={() => {
						manager.closeAll('cancel')
					}}
				>
					Close all
				</button>
			</Modal>
		))
		void confirmation.result.then((answer) => {
			if (answer.status === 'resolved' && answer.value) setDraft(name)
		})
	}

	return (
		<Shell
			title='Edit item'
			description='Change the name and save the item.'
		>
			<form
				className='grid gap-3'
				onSubmit={(event) => {
					event.preventDefault()
					overlay.resolve(draft)
				}}
			>
				<label className='grid gap-1'>
					Name
					<input
						className='rounded border px-2 py-1'
						value={draft}
						onChange={(event) => {
							setDraft(event.target.value)
						}}
					/>
				</label>
				<div className='flex flex-wrap gap-3'>
					<button type='submit'>Save</button>
					<button
						type='button'
						onClick={showConfirmation}
					>
						Reset draft
					</button>
					<button
						type='button'
						onClick={removeOpener}
					>
						Remove opener
					</button>
					<button
						type='button'
						onClick={dispose}
					>
						Unmount provider
					</button>
				</div>
			</form>
		</Shell>
	)
}

function Actions({
	showOpener,
	removeOpener,
	dispose,
	track,
	returnFocus,
}: {
	showOpener: boolean
	removeOpener: () => void
	dispose: () => void
	track: <Result>(session: OverlaySession<Result>) => void
	returnFocus: () => HTMLElement | null
}) {
	const manager = useOverlay()
	const { Modal, Alert, Drawer } = useShells()

	function show(Surface: ComponentType<ShellProps>, title: string) {
		track(
			manager.open<Record<string, never>, boolean>(({ overlay }) => (
				<Surface
					title={title}
					description='Confirm your choice.'
				>
					<button
						type='button'
						onClick={() => {
							overlay.resolve(true)
						}}
					>
						Confirm
					</button>
				</Surface>
			)),
		)
	}

	return (
		<div className='flex flex-wrap gap-4'>
			{showOpener && (
				<button
					type='button'
					onClick={() => {
						track(
							manager.open(
								Editor,
								{
									name: 'Warehouse item',
									sheet: false,
									removeOpener,
									dispose,
								},
								{ returnFocus },
							),
						)
					}}
				>
					Edit in modal
				</button>
			)}
			<button
				type='button'
				onClick={() => {
					track(
						manager.open(Editor, {
							name: 'Warehouse item',
							sheet: true,
							removeOpener,
							dispose,
						}),
					)
				}}
			>
				Edit in sheet
			</button>
			<button
				type='button'
				onClick={() => {
					const details = manager.open<{ message: string }>(
						({ message, overlay }) => (
							<Modal title='Details'>
								<p>{message}</p>
								<button
									type='button'
									onClick={() => {
										overlay.update({ message: 'Inventory loaded' })
									}}
								>
									Update details
								</button>
							</Modal>
						),
						{ message: 'Loading…' },
					)
					track(details)
				}}
			>
				View details
			</button>
			<button
				type='button'
				onClick={() => {
					show(Alert, 'Confirm alert')
				}}
			>
				Show alert
			</button>
			{Drawer && (
				<button
					type='button'
					onClick={() => {
						show(Drawer, 'Confirm drawer')
					}}
				>
					Show drawer
				</button>
			)}
		</div>
	)
}

export function OverlayExample(shells: Shells) {
	const [mounted, setMounted] = useState(true)
	const [showOpener, setShowOpener] = useState(true)
	const [result, setResult] = useState('Ready')
	const [present, setPresent] = useState(false)
	const heading = useRef<HTMLHeadingElement>(null)
	const replacement = useRef<HTMLButtonElement>(null)

	function track<Result>(session: OverlaySession<Result>) {
		setPresent(true)
		void session.result.then((answer) => {
			setResult(answer.status === 'resolved' ? `Saved ${String(answer.value)}` : answer.reason)
		})
		void session.closed.then(() => {
			setPresent(false)
		})
	}

	return (
		<section className='grid gap-4 p-6'>
			<h1
				ref={heading}
				tabIndex={-1}
				className='text-xl font-semibold'
			>
				Inventory
			</h1>
			{!showOpener && (
				<button
					type='button'
					ref={replacement}
					onClick={() => {
						setShowOpener(true)
					}}
				>
					Restore opener
				</button>
			)}
			<ShellContext.Provider value={shells}>
				{mounted && (
					<OverlayProvider returnFocus={() => heading.current}>
						<Actions
							showOpener={showOpener}
							removeOpener={() => {
								setShowOpener(false)
							}}
							dispose={() => {
								setMounted(false)
							}}
							track={track}
							returnFocus={() => replacement.current}
						/>
					</OverlayProvider>
				)}
			</ShellContext.Provider>
			<output data-testid='overlay-result'>{result}</output>
			<output data-testid='overlay-presence'>{present ? 'Mounted' : 'Removed'}</output>
		</section>
	)
}
