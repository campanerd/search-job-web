import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bodiesOf, davi, json, renderApp, stubApi, tokenBody } from '../test/app'

const googleScript = () =>
  document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]')

afterEach(() => {
  vi.unstubAllGlobals()
  googleScript()?.remove()
})

const CLIENT_ID = 'cliente-de-teste'
const noSession = {
  'POST /api/auth/refresh': () => json({ detail: 'expired' }, 401),
  'GET /api/auth/options': () => json({ passwordReset: true, googleClientId: CLIENT_ID }),
}
const home = {
  'GET /api/users/me': () => json(davi),
  'GET /api/profiles': () => json([]),
}

/** Google falso: o botão devolve sempre a mesma credencial. */
function stubGoogle() {
  let callback: (response: { credential: string }) => void = () => {}
  const initialize = vi.fn<(config: { client_id: string; callback: typeof callback }) => void>(
    (config) => {
      callback = config.callback
    },
  )
  const renderButton = (parent: HTMLElement) => {
    const button = document.createElement('button')
    button.textContent = 'Fazer login com o Google'
    button.addEventListener('click', () => callback({ credential: 'credencial-de-teste' }))
    parent.replaceChildren(button)
  }
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } })
  return initialize
}

describe('Entrar com o Google', () => {
  it('desligado no back: sem botão, sem link de senha e sem script do Google', async () => {
    const fetchMock = stubApi({
      ...noSession,
      'GET /api/auth/options': () => json({ passwordReset: false, googleClientId: null }),
    })
    renderApp('/entrar')
    await screen.findByLabelText('E-mail')
    await waitFor(() =>
      expect(fetchMock.mock.calls.map(([url]) => url)).toContain('/api/auth/options'),
    )
    expect(screen.queryByRole('link', { name: 'Esqueci minha senha' })).not.toBeInTheDocument()
    expect(googleScript()).toBeNull()
  })

  it('se as opções não carregam, vale como desligado', async () => {
    stubApi({ ...noSession, 'GET /api/auth/options': () => json({}, 500) })
    renderApp('/entrar')
    await screen.findByLabelText('E-mail')
    expect(screen.queryByRole('link', { name: 'Esqueci minha senha' })).not.toBeInTheDocument()
    expect(googleScript()).toBeNull()
  })

  it.each(['/entrar', '/cadastro'])('%s: manda a credencial e abre o app', async (path) => {
    const initialize = stubGoogle()
    const fetchMock = stubApi({
      ...noSession,
      ...home,
      'POST /api/auth/google': () => json({ ...tokenBody, passwordRemoved: false }),
    })
    renderApp(path)
    await userEvent.click(await screen.findByRole('button', { name: /com o Google/ }))

    expect(await screen.findByRole('button', { name: 'Davi: sair' })).toBeInTheDocument()
    expect(initialize.mock.calls[0]?.[0].client_id).toBe(CLIENT_ID)
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/google')).toEqual([
      { credential: 'credencial-de-teste' },
    ])
    expect(screen.queryByText(/A senha antiga foi removida/)).not.toBeInTheDocument()
  })

  it('avisa quando a senha antiga foi removida, até a pessoa fechar', async () => {
    stubGoogle()
    stubApi({
      ...noSession,
      ...home,
      'POST /api/auth/google': () => json({ ...tokenBody, passwordRemoved: true }),
    })
    renderApp('/entrar')
    await userEvent.click(await screen.findByRole('button', { name: /com o Google/ }))
    expect(await screen.findByText(/A senha antiga foi removida por segurança/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Entendi' }))
    expect(screen.queryByText(/A senha antiga foi removida/)).not.toBeInTheDocument()
  })

  it.each([
    [401, 'O Google não confirmou a sua conta.'],
    [409, 'Entre com a sua senha.'],
    [429, 'Muitas tentativas seguidas.'],
    [503, 'desligado no momento'],
  ])('explica a recusa (%i) sem tentar renovar a sessão', async (status, message) => {
    stubGoogle()
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/google': () => json({ detail: 'refused' }, status),
    })
    renderApp('/entrar')
    await userEvent.click(await screen.findByRole('button', { name: /com o Google/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    // Só a renovação de quando o app abre.
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/refresh')).toHaveLength(1)
  })

  it('se o script do Google não carrega, sobra o e-mail e a senha', async () => {
    stubApi(noSession)
    renderApp('/entrar')
    await waitFor(() => expect(googleScript()).not.toBeNull())
    fireEvent.error(googleScript() as HTMLScriptElement)
    expect(await screen.findByText(/O botão do Google não carregou/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled()
  })
})
