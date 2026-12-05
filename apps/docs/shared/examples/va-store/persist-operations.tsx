'use client'

import { useState } from 'react'

import { createDemoSource } from './persist-operations/adapter'
import { OperationControls } from './persist-operations/controls'
import { createPanel } from './persist-operations/store'

export default function PersistOperationsExample() {
	const [example] = useState(() => {
		const server = createDemoSource()
		return { ...server, panel: createPanel(server.adapter) }
	})
	return (
		<example.panel.Provider>
			<OperationControls
				panel={example.panel}
				delayRead={example.delayRead}
				setFailWrites={example.setFailWrites}
			/>
		</example.panel.Provider>
	)
}
