import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bodiesOf, davi, json, renderApp, stubApi } from '../test/app'

afterEach(() => vi.unstubAllGlobals())

const noSession = {
  'POST /api/auth/refresh': () => json({ detail: 'expired' }, 401),
  'GET /api/auth/options': () => json({ passwordReset: true, googleClientId: null }),
}
const noContent = () => new Response(null, { status: 204 })
const LINK = '/nova-senha#token=token-de-teste'

describe('Esqueci minha senha', () => {
  it('da entrada até o aviso, que é o mesmo exista a conta ou não', async () => {
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/forgot-password': () => new Response(null, { status: 202 }),
    })
    renderApp('/entrar')
    await userEvent.click(await screen.findByRole('link', { name: 'Esqueci minha senha' }))
    await userEvent.type(screen.getByLabelText('E-mail'), ' ana@example.com ')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar o link' }))

    expect(
      await screen.findByText(/Se este e-mail tiver uma conta, enviamos um link/),
    ).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/forgot-password')).toEqual([
      { email: 'ana@example.com' },
    ])
  })

  it('confere o e-mail antes e explica o limite e o serviço desligado', async () => {
    let status = 429
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/forgot-password': () => json({ detail: 'in English' }, status),
    })
    renderApp('/esqueci-senha')
    const send = () => userEvent.click(screen.getByRole('button', { name: 'Enviar o link' }))
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana')
    await send()
    expect(screen.getByText('Escreva um e-mail válido.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/forgot-password')).toEqual([])

    await userEvent.type(screen.getByLabelText('E-mail'), '@example.com')
    await send()
    expect(await screen.findByText(/Muitas tentativas seguidas/)).toBeInTheDocument()
    status = 503
    await send()
    expect(await screen.findByText(/está desligada no momento/)).toBeInTheDocument()
  })
})

describe('Nova senha', () => {
  it('troca a senha com o token do link e leva à entrada com o aviso', async () => {
    const fetchMock = stubApi({ ...noSession, 'POST /api/auth/reset-password': noContent })
    renderApp(LINK)
    await userEvent.type(await screen.findByLabelText('Nova senha'), 'uma frase bem longa')
    await userEvent.click(screen.getByRole('button', { name: 'Trocar a senha' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByText('Senha trocada. Entre com a senha nova.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/reset-password')).toEqual([
      { token: 'token-de-teste', password: 'uma frase bem longa' },
    ])
  })

  it('tira o token da barra de endereço e não guarda em lugar nenhum', async () => {
    stubApi(noSession)
    window.history.replaceState(null, '', LINK)
    renderApp(null)
    expect(await screen.findByLabelText('Nova senha')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/nova-senha')
    expect(window.location.hash).toBe('')
    expect(JSON.stringify(window.history.state)).not.toContain('token-de-teste')
    expect(localStorage).toHaveLength(0)
    expect(sessionStorage).toHaveLength(0)
    window.history.replaceState(null, '', '/')
  })

  it('senha curta não sai daqui; link vencido é explicado sem renovar a sessão', async () => {
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/reset-password': () => json({ detail: 'Invalid link' }, 400),
    })
    renderApp(LINK)
    const field = await screen.findByLabelText('Nova senha')
    await userEvent.type(field, 'curta')
    await userEvent.click(screen.getByRole('button', { name: 'Trocar a senha' }))
    expect(screen.getByText('A senha precisa ter de 12 a 72 caracteres.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/reset-password')).toEqual([])

    await userEvent.type(field, ' virou uma frase')
    await userEvent.click(screen.getByRole('button', { name: 'Trocar a senha' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('O link já foi usado ou venceu')
    expect(screen.getByRole('link', { name: 'Pedir um link novo' })).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/refresh')).toHaveLength(1)
  })

  it('sem token, pede para abrir o link de novo', async () => {
    stubApi(noSession)
    renderApp('/nova-senha')
    expect(await screen.findByRole('alert')).toHaveTextContent('Este link está incompleto.')
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument()
  })

  it('se havia alguém logado, sai antes de ir para a entrada', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'POST /api/auth/reset-password': noContent,
      'POST /api/auth/logout': noContent,
    })
    renderApp(LINK)
    await userEvent.type(await screen.findByLabelText('Nova senha'), 'uma frase bem longa')
    await userEvent.click(screen.getByRole('button', { name: 'Trocar a senha' }))
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/logout')).toHaveLength(1)
  })
})
