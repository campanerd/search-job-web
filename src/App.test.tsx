import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, renderApp, stubApi } from './test/app'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AppRoutes com alguém logado', () => {
  it.each<[string, string | RegExp]>([
    ['/', /^(Bom dia|Boa tarde|Boa noite), Davi/],
    ['/vagas', 'Vagas'],
    ['/candidaturas', 'Candidaturas'],
    ['/perfis', 'Perfis'],
    ['/eu', 'Davi'],
    ['/vitrine', 'Vitrine'],
  ])('%s abre a tela %s dentro da moldura', async (path, title) => {
    stubApi({ 'GET /api/users/me': () => json({ id: 2, name: 'Davi', about: null }) })
    renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Davi: sair' })).toBeInTheDocument()
  })

  it('endereço desconhecido mostra a página de não encontrado', async () => {
    stubApi({ 'GET /api/users/me': () => json({ id: 2, name: 'Davi', about: null }) })
    renderApp('/nao-existe')
    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()
  })

  it('o avatar sai: avisa o back e volta para a entrada', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json({ id: 2, name: 'Davi', about: null }),
      'POST /api/auth/logout': () => new Response(null, { status: 204 }),
    })
    renderApp('/vagas')
    await userEvent.click(await screen.findByRole('button', { name: 'Davi: sair' }))
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true)
  })
})

describe('AppRoutes sem sessão', () => {
  it('manda para a entrada quando o cookie de renovação não vale mais', async () => {
    stubApi({ 'POST /api/auth/refresh': () => json({ detail: 'expired' }, 401) })
    renderApp('/vagas')
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })
})
