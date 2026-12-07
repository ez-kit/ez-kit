'use client'

import { Header } from 'fumadocs-ui/layouts/home/slots/header'
import { useIsScrollTop } from 'fumadocs-ui/utils/use-is-scroll-top'

import styles from './landing.module.css'

export function LandingHeader() {
	const isTop = useIsScrollTop({})

	return (
		<Header
			className={styles.header}
			data-scrolled={isTop === false ? '' : undefined}
		/>
	)
}
