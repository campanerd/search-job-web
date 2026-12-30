// Cliente HTTP único. As chamadas vão para /api/... e o proxy do Vite entrega o caminho sem o
// prefixo ao back.

import { getAccessToken, notifySessionLost, refreshAccessToken } from './session'

const API_PREFIX = '/api'

/**
 * Rotas que não precisam de login: vão sem o token (um token vencido faria o back recusar a
 * chamada) e um 401 aqui é a resposta, não uma sessão vencida a renovar.
 */
const PUBLIC_PATHS = new Set([
  '/auth/options',
  '/auth/login',
  '/auth/google',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
])

type QueryValue = string | number | boolean | null | undefined

export class ApiError extends Error {
  /** Código HTTP; 0 quando o servidor nem respondeu. */
  readonly status: number
  /** Mensagem enviada pelo servidor, se houver (pode estar em inglês). */
  readonly serverMessage: string | null

  constructor(status: number, serverMessage: string | null) {
    super(serverMessage ?? `HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.serverMessage = serverMessage
  }
}

interface RequestOptions {
  query?: Record<string, QueryValue>
  body?: unknown
  signal?: AbortSignal
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }
  const text = params.toString()
  return `${API_PREFIX}${path}${text ? `?${text}` : ''}`
}

async function readServerMessage(response: Response): Promise<string | null> {
  try {
    const data: unknown = await response.json()
    if (typeof data === 'object' && data !== null) {
      const record = data as Record<string, unknown>
      for (const key of ['detail', 'message']) {
        const value = record[key]
        if (typeof value === 'string' && value.trim() !== '') {
          return value
        }
      }
    }
  } catch {
    // corpo vazio ou que não é JSON
  }
  return null
}

async function attempt(method: string, path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {}
  // FormData (envio de arquivo) vai como está: o navegador escreve o Content-Type.
  const isForm = options.body instanceof FormData
  if (options.body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json'
  }
  const token = PUBLIC_PATHS.has(path) ? null : getAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      signal: options.signal,
      headers,
      body: isForm ? (options.body as FormData) : JSON.stringify(options.body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(0, null)
  }
}

async function execute(method: string, path: string, options: RequestOptions): Promise<Response> {
  let response = await attempt(method, path, options)
  // Token de acesso vencido: renova uma vez e repete. Se a renovação for recusada, a sessão acabou.
  if (response.status === 401 && !PUBLIC_PATHS.has(path)) {
    if (await refreshAccessToken()) {
      response = await attempt(method, path, options)
    } else {
      notifySessionLost()
    }
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readServerMessage(response))
  }
  return response
}

/** Chamada que devolve JSON. */
export async function request<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await execute(method, path, options)
  return (await response.json()) as T
}

/** Chamada sem corpo na resposta (204). */
export async function send(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  await execute(method, path, options)
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Algum dado não está certo. Confira os campos e tente de novo.',
  404: 'Não encontramos o que você procurou. Pode ter sido removido.',
  409: 'Isso conflita com algo que já existe.',
  429: 'Limite de uso atingido. Tente de novo mais tarde.',
  503: 'Este recurso está desligado ou indisponível no momento.',
}

/**
 * Mensagem em português para mostrar ao usuário. `overrides` troca o texto de um código naquela
 * tela (por exemplo, o 409 de "nome repetido"). Em 429 e 503 vale a mensagem do servidor, quando
 * existe, porque o back explica o motivo em português.
 */
export function describeError(
  error: unknown,
  overrides: Partial<Record<number, string>> = {},
): string {
  if (!(error instanceof ApiError)) {
    return 'Algo deu errado. Tente de novo.'
  }
  if (error.status === 0) {
    return 'Não deu para falar com o servidor. Confira se o back está no ar.'
  }
  const override = overrides[error.status]
  if (override) {
    return override
  }
  if ((error.status === 429 || error.status === 503) && error.serverMessage) {
    return error.serverMessage
  }
  const known = DEFAULT_MESSAGES[error.status]
  if (known) {
    return known
  }
  return error.status >= 500
    ? 'Erro inesperado no servidor. Tente de novo em instantes.'
    : 'Não foi possível concluir a operação.'
}
