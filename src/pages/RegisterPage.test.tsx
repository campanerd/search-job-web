import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bodiesOf, json, renderApp, stubApi, tokenBody } from '../test/app'

afterEach(() => {
  vi.unstubAllGlobals()
})

const noSession = { 'POST /api/auth/refresh': () => json({ detail: 'expired' }, 401) }

async function fill(values: { name?: string; email?: string; password?: string }) {
  const nameField = await screen.findByLabelText(/Como você quer/)
  if (values.name) await userEvent.type(nameField, values.name)
  if (values.email) await userEvent.type(screen.getByLabelText('E-mail'), values.email)
  if (values.password) await userEvent.type(screen.getByLabelText('Senha'), values.password)
  await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
}

describe('RegisterPage', () => {
  it('cria a conta com os dados sem espaços nas pontas e já entra', async () => {
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/register': () =>
        json({ id: 2, name: 'Davi', email: 'davi@example.com', createdAt: '' }, 201),
      'POST /api/auth/login': () => json(tokenBody),
      'GET /api/users/me': () => json({ id: 2, name: 'Davi', about: null }),
      'GET /api/profiles': () => json([]),
    })
    renderApp('/cadastro')
    await fill({ name: '  Davi ', email: ' davi@example.com ', password: 'uma frase bem longa' })

    expect(await screen.findByRole('button', { name: 'Davi: sair' })).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/register')).toEqual([
      { name: 'Davi', email: 'davi@example.com', password: 'uma frase bem longa' },
    ])
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/login')).toEqual([
      { email: 'davi@example.com', password: 'uma frase bem longa' },
    ])
  })

  it('confere os campos antes de chamar o servidor', async () => {
    const fetchMock = stubApi(noSession)
    renderApp('/cadastro')
    await fill({ name: 'Davi', email: 'sem-arroba', password: 'curta' })

    expect(screen.getByText('Escreva um e-mail válido.')).toBeInTheDocument()
    expect(screen.getByText('A senha precisa ter de 12 a 72 caracteres.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/register')).toEqual([])
  })

  it('não aceita senha igual ao e-mail', async () => {
    stubApi(noSession)
    renderApp('/cadastro')
    await fill({ name: 'Davi', email: 'davi@example.com', password: 'davi@example.com' })
    expect(screen.getByText('A senha não pode ser igual ao e-mail ou ao nome.')).toBeInTheDocument()
  })

  it('e-mail ou nome já usados: explica sem chamar o login', async () => {
    const fetchMock = stubApi({
      ...noSession,
      'POST /api/auth/register': () => json({ detail: 'Conflict' }, 409),
    })
    renderApp('/cadastro')
    await fill({ name: 'Davi', email: 'davi@example.com', password: 'uma frase bem longa' })

    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe uma conta')
    expect(bodiesOf(fetchMock, 'POST', '/api/auth/login')).toEqual([])
  })

  it('conta criada mas login falhou: diz que a conta existe', async () => {
    stubApi({
      ...noSession,
      'POST /api/auth/register': () => json({ id: 2, name: 'Davi', email: '', createdAt: '' }, 201),
      'POST /api/auth/login': () => json({ detail: 'x' }, 500),
    })
    renderApp('/cadastro')
    await fill({ name: 'Davi', email: 'davi@example.com', password: 'uma frase bem longa' })
    expect(await screen.findByRole('alert')).toHaveTextContent('Sua conta foi criada')
  })
})
