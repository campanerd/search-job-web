import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bodiesOf, davi, json, renderApp, stubApi } from '../test/app'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('Eu', () => {
  it('acrescenta habilidades com nível e salva a lista inteira', async () => {
    const fetchMock = stubApi({
      'GET /api/users/2': () => json(davi),
      'GET /api/users/2/skills': () =>
        json([{ technologyId: 1, name: 'Java', level: 'INTERMEDIATE' }]),
      'GET /api/technologies': () => json([{ id: 3, name: 'Docker' }]),
      'PUT /api/users/2/skills': (body) => json(body),
    })
    renderApp('/eu')

    const save = await screen.findByRole('button', { name: 'Salvar habilidades' })
    expect(save).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Acrescentar habilidade'), 'Docker{Enter}')
    await userEvent.selectOptions(screen.getByLabelText('Nível em Docker'), 'Estudando')
    await userEvent.click(screen.getByRole('button', { name: 'Tirar Java' }))
    await userEvent.click(save)

    expect(await screen.findByText('Salvo.')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/2/skills')).toEqual([
      [{ name: 'Docker', level: 'STUDYING' }],
    ])
  })

  it('não deixa a mesma tecnologia entrar duas vezes', async () => {
    stubApi({
      'GET /api/users/2': () => json(davi),
      'GET /api/users/2/skills': () => json([{ technologyId: 1, name: 'Java', level: 'BASIC' }]),
      'GET /api/technologies': () => json([]),
    })
    renderApp('/eu')
    await userEvent.type(await screen.findByLabelText('Acrescentar habilidade'), 'java{Enter}')
    expect(screen.getByText('java já está na lista.')).toBeInTheDocument()
  })

  it('salva o texto sobre a pessoa e atualiza o nome no menu', async () => {
    const fetchMock = stubApi({
      'GET /api/users/2': () => json(davi),
      'GET /api/users/2/skills': () => json([]),
      'PUT /api/users/2': (body) =>
        json({ ...davi, ...(body as object), updatedAt: '2026-12-14T10:00:00' }),
      'GET /api/users': () => json([davi]),
    })
    renderApp('/eu')
    const name = await screen.findByLabelText('Nome')
    await userEvent.clear(name)
    await userEvent.type(name, 'Davi C.')
    await userEvent.type(screen.getByLabelText('Um pouco sobre você'), 'Estudo Java na Fatec.')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByRole('link', { name: 'Davi C.: trocar de pessoa' }),
    ).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/2')).toEqual([
      { name: 'Davi C.', about: 'Estudo Java na Fatec.' },
    ])
  })
})
