import { NextResponse } from 'next/server'
import { z } from 'zod'

import type { NextRequest } from 'next/server'

const userSchema = z.object({ id: z.string(), name: z.string() })
const usersSchema = z.array(userSchema)
const nameSchema = z.string().trim().min(1, 'Name is required').max(80, 'Use 80 characters or fewer')
const createSchema = z.object({ name: nameSchema })
const updateSchema = createSchema.extend({ id: z.string() })
const deleteSchema = z.object({ ids: z.array(z.string()).min(1) })
const paginationSchema = z.object({
	offset: z.coerce.number().int().min(0),
	limit: z.coerce.number().int().min(1).max(100),
})

const initialUsers = ['Ada', 'Barbara', 'Carol', 'Dorothy', 'Evelyn', 'Frances', 'Grace', 'Hedy', 'Ida'].map(
	(name) => ({ id: name, name }),
)
const cookieName = 'query-source-users'

type User = z.infer<typeof userSchema>

function readUsers(request: NextRequest): User[] {
	const cookie = request.cookies.get(cookieName)
	if (cookie) {
		try {
			const stored = usersSchema.safeParse(JSON.parse(cookie.value))
			if (stored.success) return stored.data
		} catch {
			// A malformed demo cookie falls back to the original dataset.
		}
	}
	return initialUsers
}

function error(message: string, status: number) {
	return NextResponse.json({ message }, { status })
}

function saveUsers(request: NextRequest, users: User[], response: NextResponse) {
	const value = JSON.stringify(users)
	if (encodeURIComponent(value).length > 3600) return error('The demo collection is full', 422)

	// The path scopes the snapshot to this example instance and works across server instances.
	response.cookies.set(cookieName, value, {
		httpOnly: true,
		sameSite: 'lax',
		secure: request.nextUrl.protocol === 'https:',
		path: request.nextUrl.pathname,
	})
	return response
}

function nameIsTaken(users: User[], name: string, exceptId?: string) {
	return users.some((user) => user.id !== exceptId && user.name.toLowerCase() === name.toLowerCase())
}

export function GET(request: NextRequest) {
	const params = request.nextUrl.searchParams
	const pagination = paginationSchema.safeParse({ offset: params.get('offset'), limit: params.get('limit') })
	if (!pagination.success) return error('Invalid offset or limit', 400)

	if (request.headers.get('x-demo-fail-read') === '1') return error('Could not refresh users. Try again.', 503)

	const { offset, limit } = pagination.data
	const search = params.get('search')?.toLowerCase() ?? ''
	const users = readUsers(request).filter((user) => user.name.toLowerCase().includes(search))
	if (params.get('sorted') === 'true') {
		const direction = params.get('descending') === 'true' ? -1 : 1
		users.sort((a, b) => direction * a.name.localeCompare(b.name))
	}
	const end = offset + limit
	return NextResponse.json(
		{ items: users.slice(offset, end), total: users.length, next: end < users.length ? end : null },
		{ headers: { 'Cache-Control': 'no-store' } },
	)
}

export async function POST(request: NextRequest) {
	const parsed = createSchema.safeParse(await request.json().catch(() => undefined))
	if (!parsed.success) return error(parsed.error.issues[0]?.message ?? 'Invalid user', 422)

	const users = readUsers(request)
	const { name } = parsed.data
	if (nameIsTaken(users, name)) return error('A user with this name already exists', 422)

	const user = { id: crypto.randomUUID(), name }
	return saveUsers(request, [user, ...users], NextResponse.json(user, { status: 201 }))
}

export async function PATCH(request: NextRequest) {
	const parsed = updateSchema.safeParse(await request.json().catch(() => undefined))
	if (!parsed.success) return error(parsed.error.issues[0]?.message ?? 'Invalid user', 422)

	const users = readUsers(request)
	const user = parsed.data
	if (!users.some(({ id }) => id === user.id)) return error('User is no longer available', 404)
	if (nameIsTaken(users, user.name, user.id)) return error('A user with this name already exists', 422)

	return saveUsers(
		request,
		users.map((original) => (original.id === user.id ? user : original)),
		NextResponse.json(user),
	)
}

export async function DELETE(request: NextRequest) {
	const parsed = deleteSchema.safeParse(await request.json().catch(() => undefined))
	if (!parsed.success) return error('Expected at least one user ID', 422)

	const ids = new Set(parsed.data.ids)
	const users = readUsers(request)
	const targeted = users.filter((user) => ids.has(user.id))
	const failed = targeted
		.filter((user) => user.id === 'Grace')
		.map((user) => ({ ...user, reason: 'Protected demo user' }))
	const deletedIds = new Set(targeted.filter((user) => user.id !== 'Grace').map(({ id }) => id))
	return saveUsers(
		request,
		users.filter((user) => !deletedIds.has(user.id)),
		NextResponse.json({ deletedIds: [...deletedIds], failed }),
	)
}
