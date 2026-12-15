import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders, AppRoutes } from './App'
import { USER_STORAGE_KEY } from './state/UserProvider'

const davi = { id: 2, name: 'Davi', about: null, createdAt: '', updatedAt: '' }

function stubApi(responses: Record<string, () => Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const handler = responses[String(input)]
      if (!handler) throw new Error(`Chamada inesperada: ${String(input)}`)
      return handler()
    }),
  )
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  )
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AppRoutes com uma pessoa escolhida', () => {
  beforeEach(() => {
    localStorage.setItem(USER_STORAGE_KEY, '2')
    stubApi({ '/api/users/2': () => Response.json(davi) })
  })

  it.each<[string, string | RegExp]>([
    ['/', /^(Bom dia|Boa tarde|Boa noite), Davi/],
    ['/vagas', 'Vagas'],
    ['/candidaturas', 'Candidaturas'],
    ['/perfis', 'Perfis'],
    ['/eu', 'Davi'],
    ['/vitrine', 'Vitrine'],
  ])('%s abre a tela %s dentro da moldura', async (path, title) => {
    renderAt(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Davi: trocar de pessoa' })).toBeInTheDocument()
  })

  it('endereço desconhecido mostra a página de não encontrado', async () => {
    renderAt('/nao-existe')
    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()
  })
})

describe('AppRoutes sem ninguém escolhido', () => {
  it('manda para "Quem está buscando?"', async () => {
    stubApi({ '/api/users': () => Response.json([davi]) })
    renderAt('/vagas')
    expect(await screen.findByRole('heading', { name: 'Quem está buscando?' })).toBeInTheDocument()
  })

  it('esquece a pessoa guardada que foi apagada no servidor', async () => {
    localStorage.setItem(USER_STORAGE_KEY, '2')
    stubApi({
      '/api/users/2': () => Response.json({ detail: 'Not Found' }, { status: 404 }),
      '/api/users': () => Response.json([]),
    })
    renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Quem está buscando?' })).toBeInTheDocument()
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull()
  })
})
