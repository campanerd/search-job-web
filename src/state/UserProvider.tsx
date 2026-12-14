import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError } from '../api/http'
import { getUser, type User } from '../api/users'
import { UserContext, type UserContextValue, type UserState } from './userContext'

export const USER_STORAGE_KEY = 'rumo.userId'

function readStoredId(): number | null {
  try {
    const value = Number(localStorage.getItem(USER_STORAGE_KEY))
    return Number.isInteger(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

function writeStoredId(id: number | null) {
  try {
    if (id === null) {
      localStorage.removeItem(USER_STORAGE_KEY)
    } else {
      localStorage.setItem(USER_STORAGE_KEY, String(id))
    }
  } catch {
    // navegador sem armazenamento: só será preciso escolher de novo
  }
}

/** Guarda no navegador quem está usando o app e confere no servidor ao abrir. */
export function UserProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<UserState>(() =>
    readStoredId() === null ? { status: 'none' } : { status: 'loading' },
  )

  useEffect(() => {
    const id = readStoredId()
    if (id === null) {
      return
    }
    const controller = new AbortController()
    getUser(id, controller.signal)
      .then((user) => setState({ status: 'ready', user }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        // Usuário apagado: esquece. Servidor fora do ar: guarda a escolha e só pede de novo.
        if (error instanceof ApiError && error.status === 404) {
          writeStoredId(null)
        }
        setState({ status: 'none' })
      })
    return () => controller.abort()
  }, [])

  const selectUser = useCallback((user: User) => {
    writeStoredId(user.id)
    setState({ status: 'ready', user })
  }, [])

  const clearUser = useCallback(() => {
    writeStoredId(null)
    setState({ status: 'none' })
  }, [])

  const value = useMemo<UserContextValue>(
    () => ({ state, selectUser, clearUser }),
    [state, selectUser, clearUser],
  )
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}
