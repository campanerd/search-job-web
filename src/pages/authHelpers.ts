import { useQuery } from '@tanstack/react-query'
import { useLocation } from 'react-router'
import { authOptionsKey, getAuthOptions, type AuthOptions } from '../api/auth'
import { describeError } from '../api/http'

export const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ALL_OFF: AuthOptions = { passwordReset: false, googleClientId: null }

/** O que o back tem ligado além de e-mail e senha. Sem resposta, vale como desligado. */
export function useAuthOptions(): AuthOptions {
  const options = useQuery({
    queryKey: authOptionsKey,
    queryFn: ({ signal }) => getAuthOptions(signal),
    retry: false,
  })
  return options.data ?? ALL_OFF
}

/** Para onde voltar depois de entrar: a tela que a pessoa tentou abrir, ou Hoje. */
export function useReturnPath(): string {
  const from = (useLocation().state as { from?: string } | null)?.from
  return from && from !== '/entrar' && from !== '/cadastro' ? from : '/'
}

const TOO_MANY = 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'

/** Mensagem das telas de entrada. O 429 do back vem em inglês, então aqui ele é trocado. */
export function describeAuthError(error: unknown, overrides: Partial<Record<number, string>>) {
  return describeError(error, { 429: TOO_MANY, ...overrides })
}
