import { createContext, useContext } from 'react'
import type { User } from '../api/users'

export type UserState = { status: 'loading' } | { status: 'none' } | { status: 'ready'; user: User }

export interface UserContextValue {
  state: UserState
  selectUser: (user: User) => void
  clearUser: () => void
}

export const UserContext = createContext<UserContextValue | null>(null)

export function useUserContext(): UserContextValue {
  const value = useContext(UserContext)
  if (!value) {
    throw new Error('UserProvider ausente')
  }
  return value
}

/** Só dentro das telas protegidas: lá sempre há um usuário escolhido. */
export function useCurrentUser(): User {
  const { state } = useUserContext()
  if (state.status !== 'ready') {
    throw new Error('Nenhum usuário escolhido')
  }
  return state.user
}
