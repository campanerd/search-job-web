import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../App'
import type { User } from '../api/users'
import { USER_STORAGE_KEY } from '../state/UserProvider'
import { WhoPage } from './WhoPage'

const ana: User = { id: 1, name: 'Ana', about: null, createdAt: '', updatedAt: '' }
const davi: User = { id: 2, name: 'Davi', about: null, createdAt: '', updatedAt: '' }

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>

/** Back falso: cada "MÉTODO /caminho" responde com o handler dado. */
function stubApi(routes: Record<string, Handler>) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`
    const handler = routes[key]
    if (!handler) throw new Error(`Chamada inesperada: ${key}`)
    return handler(init)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function Where() {
  return <p>em {useLocation().pathname}</p>
}

function renderWho(from?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[{ pathname: '/quem', state: from ? { from } : null }]}>
        <Routes>
          <Route path="quem" element={<WhoPage />} />
          <Route path="*" element={<Where />} />
        </Routes>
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

describe('WhoPage', () => {
  it('lista as pessoas e, ao escolher, guarda e volta para a tela pedida', async () => {
    stubApi({ 'GET /api/users': () => Response.json([ana, davi]) })
    renderWho('/vagas')

    await userEvent.click(await screen.findByRole('button', { name: 'Davi' }))

    expect(screen.getByText('em /vagas')).toBeInTheDocument()
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBe('2')
  })

  it('sem ninguém cadastrado, já abre o formulário de nome', async () => {
    stubApi({ 'GET /api/users': () => Response.json([]) })
    renderWho()
    expect(await screen.findByLabelText('Como você quer ser chamado?')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument()
  })

  it('cria uma pessoa nova com o nome sem espaços nas pontas e entra', async () => {
    const created: User = { ...davi, id: 9 }
    const fetchMock = stubApi({
      'GET /api/users': () => Response.json([ana]),
      'POST /api/users': () => Response.json(created, { status: 201 }),
    })
    renderWho()

    await userEvent.click(await screen.findByRole('button', { name: 'Nova pessoa' }))
    await userEvent.type(screen.getByLabelText('Como você quer ser chamado?'), '  Davi  ')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('em /')).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(post?.[1]?.body).toBe('{"name":"Davi"}')
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBe('9')
  })

  it('avisa que o nome é obrigatório sem chamar o servidor', async () => {
    const fetchMock = stubApi({ 'GET /api/users': () => Response.json([]) })
    renderWho()
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }))
    expect(screen.getByText('Escreva um nome.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('explica quando o nome já existe', async () => {
    stubApi({
      'GET /api/users': () => Response.json([]),
      'POST /api/users': () => Response.json({ detail: 'Conflict' }, { status: 409 }),
    })
    renderWho()
    await userEvent.type(await screen.findByLabelText('Como você quer ser chamado?'), 'ana')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Já existe alguém com esse nome. Escolha outro.',
    )
  })

  it('com o servidor fora do ar, explica e deixa tentar de novo', async () => {
    let calls = 0
    stubApi({
      'GET /api/users': () => {
        calls += 1
        if (calls === 1) throw new TypeError('Failed to fetch')
        return Response.json([ana])
      },
    })
    renderWho()
    expect(await screen.findByRole('alert')).toHaveTextContent(/back está no ar/)
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('button', { name: 'Ana' })).toBeInTheDocument()
  })
})
