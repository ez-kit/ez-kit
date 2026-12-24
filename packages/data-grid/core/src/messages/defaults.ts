import type { GridMessages } from './types'

/**
 * The English dictionary — the only place in the packages where a user-facing string is written.
 *
 * Shipped as the default rather than left for the consumer to supply, because a mandatory
 * dictionary would mean `<DataGrid data columns />` renders blank buttons and loses every
 * `aria-label` it has: the grid would be inaccessible until someone typed out sixty strings.
 * English is the fallback, `messages` is the replacement.
 *
 * One other language ships beside it as `messages` on `@ez-kit/data-grid-core/messages/ru`. It is
 * typed as the whole {@link GridMessages}, so a key added here without its translation there is a
 * type error rather than a half-translated dictionary whose gaps only show when they render — which
 * is also why a key added here is translated in the same change.
 */
export const defaultMessages: GridMessages = {
	grid: {
		label: 'Data grid',
		rowCount: ({ count }) => `${String(count)} rows`,
	},
	selection: {
		delete: 'Delete',
		selectRow: 'Select row',
		selectAll: 'Select all rows',
		clear: 'Clear selection',
		count: ({ count }) => `${String(count)} selected`,
		columnHeader: 'Row selection',
	},
	expanding: {
		expand: 'Expand row',
		collapse: 'Collapse row',
		columnHeader: 'Row expansion',
	},
	grouping: {
		count: ({ count }) => `(${String(count)})`,
		blank: '(Blank)',
		columnHeader: 'Group',
	},
	resizing: {
		resize: 'Resize column',
	},
	columnMenu: {
		trigger: 'Column options',
		sorting: 'Sorting',
		sortAsc: 'Asc',
		sortDesc: 'Desc',
		clearSort: 'Clear sort',
		pin: 'Pin',
		pinStart: 'Pin Left',
		pinEnd: 'Pin Right',
		unpin: 'Unpin',
		hide: 'Hide',
		order: 'Order',
		moveStart: 'Move left',
		moveEnd: 'Move right',
		grouping: 'Grouping',
		groupBy: 'Group by this column',
		ungroup: 'Ungroup',
	},
	groupBar: {
		label: 'Grouped by',
		remove: 'Remove grouping level',
		moveOuter: 'Group by this first',
		moveInner: 'Group by this later',
		add: 'Add grouping level',
	},
	rowActions: {
		columnHeader: 'Row actions',
		menu: 'Row actions',
		pinning: 'Row pinning',
		edit: 'Edit',
		delete: 'Delete',
		pinTop: 'Pin Top',
		pinBottom: 'Pin Bottom',
		unpin: 'Unpin',
		order: 'Order',
		ordering: 'Row order',
		moveUp: 'Move up',
		moveDown: 'Move down',
	},
	sorting: {
		menu: 'Sort column',
		direction: 'Sort direction',
		remove: 'Remove sort',
		empty: 'No sorts applied. Add one to start sorting.',
		trigger: 'Sort',
		ascending: 'Ascending',
		descending: 'Descending',
		reset: 'Reset Sorting',
		sortBy: 'sort by',
		thenBy: 'then by',
		add: 'Add Sort',
		moveUp: ({ label }) => `Move sort by ${label} up`,
		moveDown: ({ label }) => `Move sort by ${label} down`,
		dragSort: ({ label }) => `Reorder sort by ${label}`,
	},
	ordering: {
		dragRow: 'Reorder row',
		dragColumn: 'Reorder column',
		columnHeader: 'Row order',
		draggable: 'draggable',
		instructions:
			'Press Space to pick this item up, then the arrow keys to move it. Press Space again to drop it, or Escape to cancel.',
		rowPickedUp: ({ position, total }) => `Picked up row ${String(position)} of ${String(total)}.`,
		rowMovedTo: ({ position, total }) => `Moved the row to position ${String(position)} of ${String(total)}.`,
		rowDropped: ({ position, total }) => `Dropped the row at position ${String(position)} of ${String(total)}.`,
		rowCancelled: ({ position, total }) =>
			`Cancelled, the row is back at position ${String(position)} of ${String(total)}.`,
		columnPickedUp: ({ name, position, total }) =>
			`Picked up column ${name}, position ${String(position)} of ${String(total)}.`,
		columnMovedTo: ({ name, position, total }) =>
			`Moved column ${name} to position ${String(position)} of ${String(total)}.`,
		columnDropped: ({ name, position, total }) =>
			`Dropped column ${name} at position ${String(position)} of ${String(total)}.`,
		columnCancelled: ({ name, position, total }) =>
			`Cancelled, column ${name} is back at position ${String(position)} of ${String(total)}.`,
		sortPickedUp: ({ name, position, total }) =>
			`Picked up sort by ${name}, priority ${String(position)} of ${String(total)}.`,
		sortMovedTo: ({ name, position, total }) =>
			`Moved sort by ${name} to priority ${String(position)} of ${String(total)}.`,
		sortDropped: ({ name, position, total }) =>
			`Dropped sort by ${name} at priority ${String(position)} of ${String(total)}.`,
		sortCancelled: ({ name, position, total }) =>
			`Cancelled, sort by ${name} is back at priority ${String(position)} of ${String(total)}.`,
	},
	visibility: {
		menu: 'Column visibility',
		trigger: 'Columns',
		moveStart: 'Move up',
		moveEnd: 'Move down',
	},
	filtering: {
		trigger: 'Filter',
		placeholder: ({ label }) => `Filter ${label}…`,
		operator: 'Filter operator',
		operatorTrigger: ({ label }) => `Filter operator: ${label}`,
		any: 'Any',
		clear: 'Clear',
		clearAll: 'Clear filters',
		from: 'From',
		presets: {
			today: 'Today',
			yesterday: 'Yesterday',
			last7: 'Last 7 days',
			last30: 'Last 30 days',
			thisMonth: 'This month',
			lastMonth: 'Last month',
			weekAgo: 'A week ago',
			monthAgo: 'A month ago',
			startOfMonth: 'Start of month',
		},
		to: 'To',
		range: 'Range',
		dateRange: 'Date range',
		presetMenu: 'Quick ranges',
		search: 'Search…',
		noResults: 'No results',
		itemsError: 'Couldn’t load the options.',
	},
	operators: {
		common: {
			contains: 'Contains',
			startsWith: 'Starts with',
			endsWith: 'Ends with',
			equals: 'Equals',
			notEquals: 'Not equals',
			greaterThan: 'Greater than',
			greaterOrEqual: 'Greater than or equal',
			lessThan: 'Less than',
			lessOrEqual: 'Less than or equal',
			between: 'Between',
			in: 'Is any of',
			notIn: 'Is none of',
			isEmpty: 'Is empty',
			isNotEmpty: 'Is not empty',
		},
		date: {
			greaterThan: 'After',
			greaterOrEqual: 'On or after',
			lessThan: 'Before',
			lessOrEqual: 'On or before',
		},
		boolean: {
			equals: 'Is',
			notEquals: 'Is not',
		},
	},
	globalFiltering: {
		placeholder: 'Search…',
		label: 'Search',
	},
	pagination: {
		navigation: 'Pagination',
		page: 'Page',
		of: 'of',
		rowsPerPage: 'Rows per page',
		first: 'Go to first page',
		last: 'Go to last page',
		previous: 'Previous',
		next: 'Next',
	},
	editing: {
		title: 'Edit',
	},
	creating: {
		title: 'Create',
		trigger: '+ Add',
	},
	form: {
		sourceChanged: 'The data source changed. Reopen the form to save.',
		save: 'Save',
		cancel: 'Cancel',
	},
	deleting: {
		error: 'Could not delete the selected data. Try again.',
		confirm: 'Delete',
		cancel: 'Cancel',
		title: 'Are you sure?',
		description: 'This action cannot be undone.',
		bulkTitle: 'Delete selected rows?',
		bulkDescription: ({ count }) =>
			`Delete ${String(count)} ${count === 1 ? 'row' : 'rows'}? This action cannot be undone.`,
	},
	draft: {
		label: 'Unapplied',
		pending: 'Pending changes',
		apply: 'Apply',
		reset: 'Reset',
		sorts: ({ count }) => `${String(count)} ${count === 1 ? 'sort' : 'sorts'}`,
		filters: ({ count }) => `${String(count)} ${count === 1 ? 'filter' : 'filters'}`,
		search: 'search',
		summary: ({ label, parts }) => `${label}: ${parts.join(', ')}`,
	},
	batch: {
		incompatible: 'Some fields are no longer writable. Restore the columns or discard the affected changes.',
		failed: 'Could not apply changes.',
		label: 'Changes',
		review: 'Review changes',
		closeReview: 'Close review',
		apply: 'Apply changes',
		reset: 'Discard changes',
		restore: 'Undo delete',
		created: ({ count }) => `${String(count)} created`,
		updated: ({ count }) => `${String(count)} updated`,
		deleted: ({ count }) => `${String(count)} deleted`,
		summary: ({ count }) => `${String(count)} pending changes`,
		offPage: 'Not on this page',
		baseline: 'Current value',
		pending: 'Pending value',
		editCreated: 'Edit',
		removeCreated: 'Remove',
	},
	cells: {
		all: 'All',
		yes: 'Yes',
		no: 'No',
		pickDate: 'Pick a date',
		pickRange: 'Pick a range',
	},
	fallbacks: {
		loading: 'Loading',
		retry: 'Retry',
		empty: 'No data',
		noResults: 'No results',
		refreshing: 'Refreshing',
		loadMore: 'Load more',
		loadingMore: 'Loading more',
		loadMoreError: 'Couldn’t load more.',
	},
}
