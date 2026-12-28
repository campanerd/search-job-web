import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Application } from '../api/applications'
import { bodiesOf, davi, json, renderApp, stubApi } from '../test/app'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

const saved: Application = {
  jobId: 1,
  jobTitle: 'Dev Java Júnior',
  company: 'Acme',
  status: 'SAVED',
  appliedAt: null,
  notes: null,
  updatedAt: '2026-12-10T10:00:00',
}
const rejected: Application = {
  ...saved,
  jobId: 2,
  jobTitle: 'Back-end Kotlin',
  status: 'REJECTED',
  notes: 'Pediram 3 anos de experiência.',
}

describe('Candidaturas', () => {
  it('sem nada salvo, explica como chegar aqui', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/applications': () => json([]),
    })
    renderApp('/candidaturas')
    expect(await screen.findByText('Nada no quadro ainda')).toBeInTheDocument()
  })

  it('distribui os cards pelas colunas, com as encerradas juntas', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/applications': () => json([saved, rejected]),
    })
    renderApp('/candidaturas')
    const savedColumn = await screen.findByRole('region', { name: /Salvas/ })
    expect(within(savedColumn).getByRole('link', { name: 'Dev Java Júnior' })).toHaveAttribute(
      'href',
      '/vagas?perfil=todas&vaga=1',
    )
    const closed = screen.getByRole('region', { name: /Encerradas/ })
    expect(within(closed).getByLabelText('Situação de Back-end Kotlin')).toHaveValue('REJECTED')
    expect(within(closed).getByText('Pediram 3 anos de experiência.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: /Entrevista/ })).getByText('Nada aqui.'),
    ).toBeInTheDocument()
  })

  it('muda a situação mantendo as anotações', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/applications': () => json([rejected]),
      'PUT /api/users/me/applications/2': (body) => json({ ...rejected, ...(body as object) }),
    })
    renderApp('/candidaturas')
    await userEvent.selectOptions(
      await screen.findByLabelText('Situação de Back-end Kotlin'),
      'Entrevista',
    )
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me/applications/2')).toEqual([
      { status: 'INTERVIEW', notes: 'Pediram 3 anos de experiência.' },
    ])
  })

  it('edita as anotações', async () => {
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/applications': () => json([saved]),
      'PUT /api/users/me/applications/1': (body) => json({ ...saved, ...(body as object) }),
    })
    renderApp('/candidaturas')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Anotações de Dev Java Júnior' }),
    )
    await userEvent.type(
      screen.getByLabelText('Anotações sobre Dev Java Júnior'),
      ' Falar com Ana ',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me/applications/1')).toEqual([
      { status: 'SAVED', notes: 'Falar com Ana' },
    ])
  })

  it('tira do quadro só depois de confirmar', async () => {
    let list = [saved]
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/users/me/applications': () => json(list),
      'DELETE /api/users/me/applications/1': () => {
        list = []
        return new Response(null, { status: 200 })
      },
    })
    renderApp('/candidaturas')
    await userEvent.click(await screen.findByRole('button', { name: 'Tirar do quadro' }))
    await userEvent.click(screen.getByRole('button', { name: 'Tirar' }))
    expect(await screen.findByText('Nada no quadro ainda')).toBeInTheDocument()
  })
})
