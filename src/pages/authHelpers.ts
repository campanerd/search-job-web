import { useLocation } from 'react-router'
import { describeError } from '../api/http'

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
