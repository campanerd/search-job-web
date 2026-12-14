import { request } from './http'

/** Pessoa que usa o app. Sem login: só o nome, único sem diferenciar maiúsculas. */
export interface User {
  id: number
  name: string
  about: string | null
  createdAt: string
  updatedAt: string
}

export const usersQueryKey = ['users'] as const

export const listUsers = (signal?: AbortSignal) => request<User[]>('GET', '/users', { signal })

export const getUser = (id: number, signal?: AbortSignal) =>
  request<User>('GET', `/users/${id}`, { signal })

export const createUser = (name: string) => request<User>('POST', '/users', { body: { name } })

const USER_COLORS = [
  { background: 'var(--sun-400)', color: 'var(--sun-900)' },
  { background: 'var(--coral-400)', color: 'var(--ink)' },
  { background: 'var(--mint-400)', color: 'var(--mint-900)' },
  { background: 'var(--lilac-400)', color: 'var(--lilac-900)' },
  { background: 'var(--cobalt-200)', color: 'var(--cobalt-800)' },
] as const

/** Cor fixa de cada pessoa (pelo id), para o avatar ser sempre o mesmo. */
export function userColor(id: number) {
  return USER_COLORS[Math.abs(id) % USER_COLORS.length] ?? USER_COLORS[0]
}

/** Inicial do nome, para o avatar. */
export function userInitial(name: string): string {
  return name.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?'
}
