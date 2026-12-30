import { createContext, useContext } from 'react'
import type { User } from '../api/users'

export type UserState = { status: 'loading' } | { status: 'none' } | { status: 'ready'; user: User }

export interface UserContextValue {
  state: UserState
  /** Entra com e-mail e senha. Erros sobem como `ApiError` para a tela explicar. */
  signIn: (email: string, password: string) => Promise<void>
  /** Entra com a credencial que o Google devolveu. */
  signInWithGoogle: (credential: string) => Promise<void>
  signOut: () => Promise<void>
  /** Aviso sobre a conta, para mostrar depois de entrar. */
  notice: string | null
  dismissNotice: () => void
  /** Troca os dados de quem está logado (por exemplo, depois de editar o nome). */
  selectUser: (user: User) => void
}

export const UserContext = createContext<UserContextValue | null>(null)

export function useUserContext(): UserContextValue {
  const value = useContext(UserContext)
  if (!value) {
    throw new Error('AuthProvider ausente')
  }
  return value
}

/** Só dentro das telas protegidas: lá sempre há alguém logado. */
export function useCurrentUser(): User {
  const { state } = useUserContext()
  if (state.status !== 'ready') {
    throw new Error('Ninguém logado')
  }
  return state.user
}
