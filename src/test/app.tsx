import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { BrowserRouter, MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { AppProviders, AppRoutes } from '../App'
import type { User } from '../api/users'

/** DEV, para as telas mostrarem também a busca de vagas. */
export const davi: User = {
  id: 2,
  name: 'Davi',
  about: null,
  role: 'DEV',
  createdAt: '2026-12-01T10:00:00',
  updatedAt: '2026-12-01T10:00:00',
}

export type Handler = (body: unknown, url: URL) => Response | Promise<Response>

export const tokenBody = { accessToken: 'token-de-teste', tokenType: 'Bearer', expiresIn: 900 }

/** O que o back responde a quem já tem a sessão (cookie de renovação válido): o Davi. */
const loggedInRoutes: Record<string, Handler> = {
  'POST /api/auth/refresh': () => Response.json(tokenBody),
}

/**
 * Back falso. Cada chave é "MÉTODO /api/caminho" (com ou sem a query); a com query ganha.
 * Chamada que nenhuma chave cobre falha o teste, para nada escapar sem ser visto.
 */
export function stubApi(routes: Record<string, Handler>) {
  const all = { ...loggedInRoutes, ...routes }
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const method = init?.method ?? 'GET'
    const url = new URL(String(input), 'http://localhost')
    const handler =
      all[`${method} ${url.pathname}${url.search}`] ?? all[`${method} ${url.pathname}`]
    if (!handler) throw new Error(`Chamada inesperada: ${method} ${url.pathname}${url.search}`)
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined
    return handler(body, url)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Corpo das chamadas feitas com o método e o caminho dados, na ordem. */
export function bodiesOf(fetchMock: ReturnType<typeof stubApi>, method: string, path: string) {
  return fetchMock.mock.calls
    .filter(([input, init]) => {
      const url = new URL(String(input), 'http://localhost')
      return (init?.method ?? 'GET') === method && url.pathname === path
    })
    .map(([, init]) => (typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : null))
}

export const json = (data: unknown, status = 200) => Response.json(data, { status })

export const page = <T,>(items: T[]) => ({
  items,
  page: 0,
  size: 30,
  totalItems: items.length,
  totalPages: items.length === 0 ? 0 : 1,
})

/**
 * O app inteiro numa URL, com o Davi já logado (ver `loggedInRoutes`). Com `null`, usa a barra de
 * endereço do navegador, para os testes que olham o que fica nela.
 */
export function renderApp(path: string | null) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <AppProviders client={client}>
      {path === null ? (
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      ) : (
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      )}
    </AppProviders>,
  )
}
