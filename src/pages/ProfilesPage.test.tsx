import { screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Profile } from '../api/profiles'
import { bodiesOf, davi, json, renderApp, stubApi } from '../test/app'
import { backendProfile } from '../test/fixtures'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('Perfis', () => {
  it('sem perfis, convida a criar o primeiro', async () => {
    stubApi({ 'GET /api/users/me': () => json(davi), 'GET /api/profiles': () => json([]) })
    renderApp('/perfis')
    await userEvent.click(await screen.findByRole('button', { name: 'Criar o primeiro perfil' }))
    expect(screen.getByLabelText('Nome do perfil')).toBeInTheDocument()
  })

  it('cria o perfil e depois grava as tecnologias com o peso só nas desejáveis', async () => {
    let profiles: Profile[] = []
    const created: Profile = { ...backendProfile, id: 11, name: 'Java remoto' }
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json(profiles),
      'GET /api/technologies': () => json([{ id: 1, name: 'Java' }]),
      'POST /api/profiles': () => {
        profiles = [created]
        return json(created, 201)
      },
      'PUT /api/profiles/11/technologies': (body) => json(body),
      'GET /api/profiles/11/technologies': () => json([]),
    })
    renderApp('/perfis?perfil=novo')

    await userEvent.type(await screen.findByLabelText('Nome do perfil'), '  Java remoto ')
    await userEvent.selectOptions(screen.getByLabelText('Modalidade'), 'Remoto')
    const picker = screen.getByLabelText('Acrescentar tecnologia')
    await userEvent.type(picker, 'Java{Enter}')
    await userEvent.type(picker, 'PHP{Enter}')
    await userEvent.selectOptions(screen.getByLabelText('Como conta PHP'), 'Evitar')
    await userEvent.click(screen.getByRole('button', { name: 'Criar perfil' }))

    // O aviso reaparece quando a tela troca para o editor do perfil recém-criado.
    await waitFor(() => expect(screen.getByText('Perfil salvo.')).toBeInTheDocument())
    expect(bodiesOf(fetchMock, 'POST', '/api/profiles')[0]).not.toHaveProperty('userId')
    expect(bodiesOf(fetchMock, 'POST', '/api/profiles')[0]).toMatchObject({
      name: 'Java remoto',
      workMode: 'REMOTE',
      level: null,
      city: null,
      minSalary: null,
    })
    expect(bodiesOf(fetchMock, 'PUT', '/api/profiles/11/technologies')[0]).toEqual([
      { name: 'Java', requirement: 'PREFERRED', weight: 5 },
      { name: 'PHP', requirement: 'AVOID', weight: null },
    ])
  })

  it('valida o nome e o salário antes de chamar o servidor', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([]),
    })
    renderApp('/perfis?perfil=novo')
    await userEvent.type(await screen.findByLabelText('Salário mínimo'), '4.000')
    await userEvent.click(screen.getByRole('button', { name: 'Criar perfil' }))
    expect(screen.getByText('Dê um nome ao perfil.')).toBeInTheDocument()
    expect(screen.getByText('Use só números, sem pontos (ex.: 4000).')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', '/api/profiles')).toHaveLength(0)
  })

  it('explica o nome repetido', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([]),
      'POST /api/profiles': () => json({}, 409),
    })
    renderApp('/perfis?perfil=novo')
    await userEvent.type(await screen.findByLabelText('Nome do perfil'), 'Java')
    await userEvent.click(screen.getByRole('button', { name: 'Criar perfil' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você já tem um perfil com esse nome.',
    )
  })

  it('abre o perfil com as tecnologias e aplica a sugestão da IA sem salvar', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([backendProfile]),
      'GET /api/profiles/10/technologies': () =>
        json([{ technologyId: 1, name: 'Java', requirement: 'REQUIRED', weight: 5 }]),
      'POST /api/profiles/10/ai/suggest': () =>
        json({
          level: null,
          area: null,
          workMode: null,
          contractType: 'CLT',
          technologies: [
            { name: 'Java', requirement: 'REQUIRED', technologyId: 1 },
            { name: 'Spring', requirement: 'PREFERRED', technologyId: null },
          ],
        }),
    })
    renderApp('/perfis')

    const list = await screen.findByRole('navigation', { name: 'Seus perfis' })
    expect(within(list).getByRole('button', { name: /Back-end Java/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(await screen.findByLabelText('Como conta Java')).toHaveValue('REQUIRED')

    await userEvent.click(screen.getByRole('button', { name: 'Sugerir com IA' }))

    expect(await screen.findByText(/A IA preencheu o formulário/)).toBeInTheDocument()
    expect(screen.getByLabelText('Contrato')).toHaveValue('CLT')
    expect(screen.getByLabelText('Como conta Spring')).toHaveValue('PREFERRED')
    expect(bodiesOf(fetchMock, 'PUT', '/api/profiles/10')).toHaveLength(0)
  })

  it('mostra a mensagem do back quando a IA está desligada', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([backendProfile]),
      'GET /api/profiles/10/technologies': () => json([]),
      'POST /api/profiles/10/ai/suggest': () =>
        json({ detail: 'A IA está desligada neste computador.' }, 503),
    })
    renderApp('/perfis')
    await userEvent.click(await screen.findByRole('button', { name: 'Sugerir com IA' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A IA está desligada neste computador.',
    )
  })

  it('apaga o perfil só depois de confirmar', async () => {
    let profiles = [backendProfile]
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json(profiles),
      'GET /api/profiles/10/technologies': () => json([]),
      'DELETE /api/profiles/10': () => {
        profiles = []
        return new Response(null, { status: 200 })
      },
    })
    renderApp('/perfis')
    await userEvent.click(await screen.findByRole('button', { name: 'Apagar' }))
    expect(bodiesOf(fetchMock, 'DELETE', '/api/profiles/10')).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    expect(await screen.findByText('Você ainda não tem perfis')).toBeInTheDocument()
  })
})
