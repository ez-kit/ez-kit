import { pagePreview } from '@/lib/open-graph'

export const alt = 'ez-kit – Open source tools for React'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
	return pagePreview('Build more. Wire less.', 'Open source tools for React')
}
