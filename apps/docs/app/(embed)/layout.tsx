import { FrameBridge } from '@/components/frame-bridge'

import { sans } from '../fonts'

import './examples/_styles/reset.css'

import type { ReactNode } from 'react'

// Blocking script: read ?theme before first paint so the iframe never flashes
// the wrong theme. Sets `.dark` (shadcn/tailwind custom-variant) and data-theme.
const themeBootstrap = `(function(){try{var p=new URLSearchParams(location.search);var d=p.get('theme')==='dark';document.documentElement.classList.toggle('dark',d);document.documentElement.setAttribute('data-theme',d?'dark':'light');if(p.get('surface')==='landing')document.documentElement.setAttribute('data-surface','landing');}catch(e){}})();`

export default function EmbedLayout({ children }: { children: ReactNode }) {
	return (
		<html
			lang='en'
			className={sans.variable}
			suppressHydrationWarning
		>
			<head>
				<script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
			</head>
			<body>
				<FrameBridge />
				<div className='embed-root'>{children}</div>
			</body>
		</html>
	)
}
