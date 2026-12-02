import { createContextStore } from '@ez-kit/va-store'
import { proxy } from 'valtio'

type Filters = { q: string; page: number }

export const filters = createContextStore(() => proxy<Filters>({ q: '', page: 1 }))
