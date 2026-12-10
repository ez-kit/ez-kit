'use client'

import { useOverlayControls } from '@ez-kit/overlay-react'
import { useOverlayDialogProps } from '@ez-kit/overlay-react/adapters/shadcn'
import { Dialog } from 'radix-ui'
import { useId } from 'react'

import type { ReactNode } from 'react'

type ExampleProps = { title: ReactNode; description?: ReactNode; children: ReactNode }

const backdrop =
	'fixed inset-0 z-50 bg-black/50 motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 duration-200'
const panel =
	'fixed z-50 grid gap-4 overflow-auto bg-background p-6 text-foreground shadow-lg outline-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out duration-200'
const modal =
	'top-1/2 left-1/2 max-h-[90vh] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95'
const sheet =
	'inset-y-0 right-0 w-3/4 max-w-sm border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right'

export function ExampleModal(props: ExampleProps) {
	return (
		<ExampleDialog
			{...props}
			placement={modal}
		/>
	)
}

export function ExampleSheet(props: ExampleProps) {
	return (
		<ExampleDialog
			{...props}
			placement={sheet}
		/>
	)
}

function ExampleDialog({ title, description, children, placement }: ExampleProps & { placement: string }) {
	const { close } = useOverlayControls()
	const { rootProps, overlayProps, contentProps } = useOverlayDialogProps()
	const titleId = useId()
	return (
		<Dialog.Root {...rootProps}>
			<Dialog.Portal>
				<Dialog.Overlay
					{...overlayProps}
					className={backdrop}
					data-overlay-backdrop=''
				/>
				<Dialog.Content
					{...contentProps}
					className={`${panel} ${placement}`}
					data-overlay-content=''
					aria-labelledby={titleId}
					{...(description == null ? { 'aria-describedby': undefined } : {})}
				>
					<Dialog.Title
						id={titleId}
						className='text-lg font-semibold'
					>
						{title}
					</Dialog.Title>
					{description != null && <Dialog.Description>{description}</Dialog.Description>}
					{children}
					<footer
						className='flex justify-end'
						data-testid='overlay-example-footer'
					>
						<button
							type='button'
							onClick={() => {
								close('cancel')
							}}
						>
							Close
						</button>
					</footer>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
