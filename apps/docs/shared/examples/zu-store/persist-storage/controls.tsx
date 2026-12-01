'use client'

import { useId } from 'react'
import { useStore } from 'zustand'

import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

import type { createPreferences } from './store'

export function PreferenceControls({ prefs }: { prefs: ReturnType<typeof createPreferences> }) {
	const store = prefs.useStore()
	const theme = prefs.useSelector((s) => s.theme)
	const fontScale = prefs.useSelector((s) => s.fontScale)
	const { restore, write } = useStore(store.persist.status)
	const restoring = restore === 'idle' || restore === 'pending'
	const themeId = useId()
	const fontScaleId = useId()
	return (
		<div className='space-y-3'>
			<p role='status'>
				Restore: {restore} · Write: {write}
			</p>
			<div className='flex flex-wrap gap-4'>
				<div className='flex items-center gap-2'>
					<label htmlFor={themeId}>Theme</label>
					<NativeSelect
						id={themeId}
						disabled={restoring}
						value={theme}
						onChange={(event) => {
							store.setState({ theme: event.target.value === 'dark' ? 'dark' : 'light' })
						}}
					>
						<NativeSelectOption value='light'>Light</NativeSelectOption>
						<NativeSelectOption value='dark'>Dark</NativeSelectOption>
					</NativeSelect>
				</div>
				<div className='flex items-center gap-2'>
					<label htmlFor={fontScaleId}>Font scale</label>
					<NativeSelect
						id={fontScaleId}
						disabled={restoring}
						value={fontScale}
						onChange={(event) => {
							store.setState({ fontScale: Number(event.target.value) })
						}}
					>
						<NativeSelectOption value='1'>100%</NativeSelectOption>
						<NativeSelectOption value='1.25'>125%</NativeSelectOption>
						<NativeSelectOption value='1.5'>150%</NativeSelectOption>
					</NativeSelect>
				</div>
			</div>
		</div>
	)
}
