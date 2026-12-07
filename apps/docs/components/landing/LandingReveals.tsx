'use client'

import { useEffect, useRef } from 'react'

import styles from './landing.module.css'

import type { ReactNode } from 'react'

export function LandingReveals({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const root = ref.current
		if (!root || typeof IntersectionObserver === 'undefined') return

		const targets = root.querySelectorAll(
			'[data-reveal="scroll"]:not([data-reveal-state="entered"], [data-reveal-state="visible"])',
		)
		const observer = new IntersectionObserver(
			(entries) => {
				for (const { target, isIntersecting } of entries) {
					const state = target.getAttribute('data-reveal-state')
					if (state === 'entered' || state === 'visible') continue
					if (!isIntersecting) {
						target.setAttribute('data-reveal-state', 'pending')
						continue
					}
					target.setAttribute('data-reveal-state', state === 'pending' ? 'entered' : 'visible')
					observer.unobserve(target)
				}
			},
			{ rootMargin: '0px 0px -24px' },
		)

		for (const target of targets) observer.observe(target)
		return () => {
			observer.disconnect()
		}
	}, [])

	return (
		<div
			ref={ref}
			className={styles.reveals}
		>
			{children}
		</div>
	)
}
