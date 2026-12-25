'use client'

import { DataGrid, createColumns } from '@ez-kit/data-grid-heroui'
import { createStoreCache } from '@ez-kit/zu-store'
import { persist } from '@ez-kit/zu-store/persist'
import { createSearchParamsStorage, ReactRouterPersistProvider } from '@ez-kit/zu-store/persist/url/react-router'
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'
import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { createStore } from 'zustand/vanilla'

import type { TableState, GridFeatures } from '@ez-kit/data-grid-react'

type Row = { id: string; name: string; site: string }
type Section = { id: string; title: string; rows: Row[] }

const columns = createColumns<Row>([
	{ accessorKey: 'name', header: 'Name' },
	{ accessorKey: 'site', header: 'Site' },
])

// Validate the contents of a shared URL before passing it to the grid.
const columnId = z.enum(['name', 'site'])
const urlSchema = z.object({
	sorting: z
		.array(z.object({ id: columnId, desc: z.boolean() }))
		.max(1)
		.catch([]),
	columnFilters: z.array(z.object({ id: columnId, value: z.string() })).catch([]),
	pagination: z
		.object({
			pageIndex: z.number().int().nonnegative(),
			pageSize: z.literal([10, 20, 50]),
		})
		.catch({ pageIndex: 0, pageSize: 10 }),
})

type State = TableState<GridFeatures>
type UrlState = Pick<State, 'sorting' | 'columnFilters' | 'pagination'>

type GridState = Partial<State> & UrlState

const cache = createStoreCache()
const grid = cache.createCachedStore(
	() =>
		createStore<GridState>()(
			persist<GridState, UrlState>(
				() => ({ sorting: [], columnFilters: [], pagination: { pageIndex: 0, pageSize: 10 } }),
				{
					storage: createSearchParamsStorage({ restoreBehavior: 'store', history: 'push' }),
					partialize: ({ sorting, columnFilters, pagination }) => ({ sorting, columnFilters, pagination }),
					validate: (value) => urlSchema.parse(value),
				},
			),
		),
	{ name: 'dashboard-grid' },
)

// Stand-in for a paginated endpoint accepting the grid state directly.
function queryRows(rows: Row[], { sorting, columnFilters, pagination }: UrlState) {
	const matches = rows.filter((row) =>
		columnFilters.every(
			({ id, value }) =>
				(id === 'name' || id === 'site') && row[id].toLowerCase().includes(String(value).toLowerCase()),
		),
	)
	const sort = sorting[0]
	const key = sort?.id
	if (sort && (key === 'name' || key === 'site')) {
		matches.sort((a, b) => a[key].localeCompare(b[key], 'en', { numeric: true }) * (sort.desc ? -1 : 1))
	}
	const start = pagination.pageIndex * pagination.pageSize
	return { data: matches.slice(start, start + pagination.pageSize), rowCount: matches.length }
}

function Grid({ rows }: { rows: Row[] }) {
	const store = grid.useStore()
	const state = grid.useSelector((s) => s)
	const { data, rowCount } = queryRows(rows, state)
	return (
		<DataGrid
			data={data}
			columns={columns}
			getRowId={(row) => row.id}
			state={state}
			onStateChange={store.setState}
			selection
			sorting={{ manual: true }}
			filtering={{ manual: true }}
			pagination={{ manual: true, rowCount, items: [10, 20, 50] }}
		/>
	)
}

const path = (id: string) => '/dashboard/' + encodeURIComponent(id)

function Dashboard({ tabs }: { tabs: Section[] }) {
	const { tabId } = useParams()
	const navigate = useNavigate()
	const first = tabs[0]
	if (!first) return <p>No tables</p>
	if (!tabId || !tabs.some((tab) => tab.id === tabId))
		return (
			<Navigate
				replace
				to={path(first.id)}
			/>
		)

	return (
		<Tabs
			selectedKey={tabId}
			onSelectionChange={(key) => void navigate(path(String(key)))}
		>
			<TabList
				aria-label='Tables'
				items={tabs}
			>
				{(tab) => <Tab id={tab.id}>{tab.title}</Tab>}
			</TabList>
			{tabs.map((tab) => (
				<TabPanel
					key={tab.id}
					id={tab.id}
					shouldForceMount
					style={({ isInert }) => (isInert ? { display: 'none' } : {})}
				>
					<grid.Provider
						id={tab.id}
						persist={{ url: tabId === tab.id }}
						gcTime={Infinity}
					>
						<Grid rows={tab.rows} />
					</grid.Provider>
				</TabPanel>
			))}
		</Tabs>
	)
}

function rows(prefix: string): Row[] {
	return Array.from({ length: 60 }, (_, i) => ({
		id: String(i + 1),
		name: prefix + '-' + String(i + 1),
		site: i % 2 ? 'Berlin' : 'London',
	}))
}

const demoTabs = [
	{ id: 'devices', title: 'Devices', rows: rows('Device') },
	{ id: 'switches', title: 'Switches', rows: rows('Switch') },
]

export default function App({ tabs = demoTabs }: { tabs?: Section[] }) {
	return (
		<BrowserRouter>
			<ReactRouterPersistProvider>
				<cache.Provider>
					<Routes>
						<Route
							path='/dashboard/:tabId?'
							element={<Dashboard tabs={tabs} />}
						/>
						<Route
							path='*'
							element={
								<Navigate
									replace
									to='/dashboard'
								/>
							}
						/>
					</Routes>
				</cache.Provider>
			</ReactRouterPersistProvider>
		</BrowserRouter>
	)
}
