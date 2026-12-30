import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadCurrentUser, login, loginWithGoogle, logout } from '../api/auth'
import { onSessionLost, refreshAccessToken } from '../api/session'
import type { User } from '../api/users'
import { UserContext, type UserContextValue, type UserState } from './userContext'

const PASSWORD_REMOVED =
  'Sua conta agora entra com o Google. A senha antiga foi removida por segurança; crie outra em Esqueci minha senha, se quiser.'

/**
 * Quem está logado. Ao abrir o app não há token na memória: tenta renovar com o cookie do back;
 * se der certo a pessoa continua logada, se não, vai para a tela de entrada.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<UserState>({ status: 'loading' })
  const [notice, setNotice] = useState<string | null>(null)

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

  const enter = useCallback(
    async (newNotice: string | null) => {
      const user = await loadCurrentUser()
      // Dados de outra pessoa que sobraram no cache não podem aparecer para esta.
      queryClient.clear()
      setNotice(newNotice)
      setState({ status: 'ready', user })
    },
    [queryClient],
  )

  const signIn = useCallback(
    async (email: string, password: string) => {
      await login(email, password)
      await enter(null)
    },
    [enter],
  )

  const signInWithGoogle = useCallback(
    async (credential: string) => {
      const passwordRemoved = await loginWithGoogle(credential)
      await enter(passwordRemoved ? PASSWORD_REMOVED : null)
    },
    [enter],
  )

  const signOut = useCallback(async () => {
    try {
      await logout()
    } finally {
      queryClient.clear()
      setState({ status: 'none' })
    }
  }, [queryClient])

  const dismissNotice = useCallback(() => setNotice(null), [])

  const selectUser = useCallback((user: User) => setState({ status: 'ready', user }), [])

  const value = useMemo<UserContextValue>(
    () => ({ state, signIn, signInWithGoogle, signOut, notice, dismissNotice, selectUser }),
    [state, signIn, signInWithGoogle, signOut, notice, dismissNotice, selectUser],
  )
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}
