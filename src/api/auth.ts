import { request, send } from './http'
import { setAccessToken } from './session'
import { getUser, type User } from './users'

interface TokenResponse {
  accessToken: string
  tokenType: string
  /** Segundos de vida do token de acesso. */
  expiresIn: number
}

interface CurrentUser {
  id: number
  name: string
  email: string
  createdAt: string
}

/** Senha: de 12 a 72 caracteres (o back confere também 72 bytes). */
export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 72

/** Cria a conta. O back não entra por você: depois disto, chame `login`. */
export const register = (name: string, email: string, password: string) =>
  request<CurrentUser>('POST', '/auth/register', { body: { name, email, password } })

/** Entra. O cookie de renovação vem do back; o token de acesso fica só na memória. */
export async function login(email: string, password: string): Promise<void> {
  const token = await request<TokenResponse>('POST', '/auth/login', { body: { email, password } })
  setAccessToken(token.accessToken)
}

/** Sai nos dois lados: o back revoga a sessão e o token some da memória. */
export async function logout(): Promise<void> {
  try {
    await send('POST', '/auth/logout')
  } finally {
    setAccessToken(null)
  }
}

/** Quem está logado (com o `about`, que `/auth/me` não traz). */
export async function loadCurrentUser(signal?: AbortSignal): Promise<User> {
  const me = await request<CurrentUser>('GET', '/auth/me', { signal })
  return getUser(me.id, signal)
}
