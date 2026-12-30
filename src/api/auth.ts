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

/** O que o back tem ligado, para a tela de entrada só mostrar o que funciona. */
export interface AuthOptions {
  passwordReset: boolean
  googleClientId: string | null
}

interface GoogleLoginResponse extends TokenResponse {
  /** A conta tinha uma senha criada sem confirmar o e-mail, e o back a removeu. */
  passwordRemoved: boolean
}

export const authOptionsKey = ['auth-options'] as const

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

export const getAuthOptions = (signal?: AbortSignal) =>
  request<AuthOptions>('GET', '/auth/options', { signal })

/** Entra com a credencial do Google. Devolve se a senha antiga da conta foi removida. */
export async function loginWithGoogle(credential: string): Promise<boolean> {
  const token = await request<GoogleLoginResponse>('POST', '/auth/google', { body: { credential } })
  setAccessToken(token.accessToken)
  return token.passwordRemoved
}

/** Pede o link de nova senha. O back responde igual, exista a conta ou não. */
export const forgotPassword = (email: string) =>
  send('POST', '/auth/forgot-password', { body: { email } })

/** Troca a senha com o token do link do e-mail. Não entra: depois disto, chame `login`. */
export const resetPassword = (token: string, password: string) =>
  send('POST', '/auth/reset-password', { body: { token, password } })

/** Sai nos dois lados: o back revoga a sessão e o token some da memória. */
export async function logout(): Promise<void> {
  try {
    await send('POST', '/auth/logout')
  } finally {
    setAccessToken(null)
  }
}

/** Quem está logado (nome e `about`). */
export const loadCurrentUser = (signal?: AbortSignal): Promise<User> => getUser(signal)
