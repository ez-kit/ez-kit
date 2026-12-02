import { createContextStore } from '@ez-kit/zu-store'
import { createStore } from 'zustand/vanilla'

type Filters = { q: string; page: number }

export const filters = createContextStore(() => createStore<Filters>()(() => ({ q: '', page: 1 })))
