import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bodiesOf, json, renderApp, stubApi, tokenBody } from '../test/app'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** Sem sessão: a renovação é recusada, então o app abre na entrada. */
const noSession = { 'POST /api/auth/refresh': () => json({ detail: 'expired' }, 401) }

async function fill(email: string, password: string) {
  const emailField = await screen.findByLabelText('E-mail')
  if (email) await userEvent.type(emailField, email)
  if (password) await userEvent.type(screen.getByLabelText('Senha'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('LoginPage', () => {
  it('entra, manda e-mail e senha e volta para a tela que a pessoa tentou abrir', async () => {
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/login': () => json(tokenBody),
      'GET /api/users/me': () => json({ id: 2, name: 'Davi', about: null }),
      'GET /api/profiles': () => json([]),
    })
    // sem sessão, /perfis leva à entrada, que guarda de onde a pessoa veio
    renderApp('/perfis')
    await fill('davi@example.com', 'uma frase bem longa')
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfis' })).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/login')).toEqual([
      { email: 'davi@example.com', password: 'uma frase bem longa' },
    ])
  })

  it('e-mail ou senha errados: mostra uma mensagem só, sem dizer qual', async () => {
    stubApi({
      ...noSession,
      'POST /api/auth/login': () => json({ detail: 'Invalid e-mail or password' }, 401),
    })
    renderApp('/entrar')
    await fill('davi@example.com', 'senha errada mesmo')
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('muitas tentativas: explica em português', async () => {
    stubApi({
      ...noSession,
      'POST /api/auth/login': () => json({ detail: 'Too many attempts, try again later' }, 429),
    })
    renderApp('/entrar')
    await fill('davi@example.com', 'senha errada mesmo')
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas seguidas')
  })

  it('campos vazios: avisa sem chamar o servidor', async () => {
    const fetchMock = stubApi(noSession)
    renderApp('/entrar')
    await fill('', '')
    expect(screen.getByText('Escreva o seu e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Escreva a sua senha.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/login')).toEqual([])
  })

  it('quem já está logado é levado para Hoje', async () => {
    stubApi({ 'GET /api/users/me': () => json({ id: 2, name: 'Davi', about: null }) })
    renderApp('/entrar')
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /^(Bom dia|Boa tarde|Boa noite), Davi/,
      }),
    ).toBeInTheDocument()
  })
})
