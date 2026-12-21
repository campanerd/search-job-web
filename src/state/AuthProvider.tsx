import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadCurrentUser, login, logout } from '../api/auth'
import { onSessionLost, refreshAccessToken } from '../api/session'
import type { User } from '../api/users'
import { UserContext, type UserContextValue, type UserState } from './userContext'

/**
 * Quem está logado. Ao abrir o app não há token na memória: tenta renovar com o cookie do back;
 * se der certo a pessoa continua logada, se não, vai para a tela de entrada.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<UserState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    const restore = async () => {
      if (!(await refreshAccessToken())) {
        return null
      }
      return loadCurrentUser().catch(() => null)
    }
    void restore().then((user) => {
      if (!cancelled) {
        setState(user ? { status: 'ready', user } : { status: 'none' })
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Renovação recusada no meio do uso (sessão derrubada, outro aparelho saiu...): volta à entrada.
  useEffect(
    () =>
      onSessionLost(() => {
        queryClient.clear()
        setState({ status: 'none' })
      }),
    [queryClient],
  )

  const signIn = useCallback(
    async (email: string, password: string) => {
      await login(email, password)
      const user = await loadCurrentUser()
      // Dados de outra pessoa que sobraram no cache não podem aparecer para esta.
      queryClient.clear()
      setState({ status: 'ready', user })
    },
    [queryClient],
  )

  const signOut = useCallback(async () => {
    try {
      await logout()
    } finally {
      queryClient.clear()
      setState({ status: 'none' })
    }
  }, [queryClient])

  const selectUser = useCallback((user: User) => setState({ status: 'ready', user }), [])

  const value = useMemo<UserContextValue>(
    () => ({ state, signIn, signOut, selectUser }),
    [state, signIn, signOut, selectUser],
  )
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}
