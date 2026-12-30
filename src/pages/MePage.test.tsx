import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bodiesOf, davi, json, renderApp, stubApi } from '../test/app'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('Eu', () => {
  it('acrescenta habilidades com nível e salva a lista inteira', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/skills': () =>
        json([{ technologyId: 1, name: 'Java', level: 'INTERMEDIATE' }]),
      'GET /api/technologies': () => json([{ id: 3, name: 'Docker' }]),
      'PUT /api/users/me/skills': (body) => json(body),
    })
    renderApp('/eu')

    const save = await screen.findByRole('button', { name: 'Salvar habilidades' })
    expect(save).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Acrescentar habilidade'), 'Docker{Enter}')
    await userEvent.selectOptions(screen.getByLabelText('Nível em Docker'), 'Estudando')
    await userEvent.click(screen.getByRole('button', { name: 'Tirar Java' }))
    await userEvent.click(save)

    expect(await screen.findByText('Salvo.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me/skills')).toEqual([
      [{ name: 'Docker', level: 'STUDYING' }],
    ])
  })

  it('não repete chaves do React na tela', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/skills': () =>
        json([
          { technologyId: 1, name: 'Java', level: 'BASIC' },
          { technologyId: 2, name: 'Docker', level: 'STUDYING' },
        ]),
      'GET /api/technologies': () =>
        json([
          { id: 3, name: 'Spring' },
          { id: 4, name: 'Spring Boot' },
        ]),
    })
    const { container } = renderApp('/eu')
    await userEvent.type(await screen.findByLabelText('Acrescentar habilidade'), 'Spring')
    await waitFor(() => expect(container.querySelectorAll('datalist option')).toHaveLength(2))

    const repeated = consoleError.mock.calls.filter(([message]) =>
      String(message).includes('children with the same key'),
    )
    expect(repeated).toEqual([])
  })

  it('não deixa a mesma tecnologia entrar duas vezes', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/skills': () => json([{ technologyId: 1, name: 'Java', level: 'BASIC' }]),
      'GET /api/technologies': () => json([]),
    })
    renderApp('/eu')
    await userEvent.type(await screen.findByLabelText('Acrescentar habilidade'), 'java{Enter}')
    expect(screen.getByText('java já está na lista.')).toBeInTheDocument()
  })

  it('salva o texto sobre a pessoa e atualiza o nome no menu', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/skills': () => json([]),
      'PUT /api/users/me': (body) =>
        json({ ...davi, ...(body as object), updatedAt: '2026-12-14T10:00:00' }),
      'GET /api/users': () => json([davi]),
    })
    renderApp('/eu')
    const name = await screen.findByLabelText('Nome')
    await userEvent.clear(name)
    await userEvent.type(name, 'Davi C.')
    await userEvent.type(screen.getByLabelText('Um pouco sobre você'), 'Estudo Java na Fatec.')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByRole('button', { name: 'Davi C.: sair' })).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me')).toEqual([
      { name: 'Davi C.', about: 'Estudo Java na Fatec.' },
    ])
  })
})
