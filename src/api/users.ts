import { request } from './http'

/** Papel da pessoa no app; quem manda é o back, aqui só decide o que mostrar. */
export type Role = 'USER' | 'DEV' | 'ADMIN'

/** Pessoa que usa o app. O nome é único, sem diferenciar maiúsculas; o e-mail só `/auth/me` traz. */
export interface User {
  id: number
  name: string
  about: string | null
  role: Role
  createdAt: string
  updatedAt: string
}

export const usersQueryKey = ['users'] as const

/** Quem está logado: o back usa o token, então a rota não leva o id. */
export const getUser = (signal?: AbortSignal) => request<User>('GET', '/users/me', { signal })

/** Só DEV e ADMIN iniciam a busca de vagas (sem papel na resposta, vale como USER). */
export const canSync = (user: User) => user.role === 'DEV' || user.role === 'ADMIN'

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
