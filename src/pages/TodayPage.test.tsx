import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncRun } from '../api/sync'
import { davi, json, page, renderApp, stubApi } from '../test/app'
import { backendProfile, job, match } from '../test/fixtures'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const run = (overrides: Partial<SyncRun>): SyncRun => ({
  id: 1,
  source: 'HIMALAYAS',
  status: 'SUCCEEDED',
  startedAt: '2026-12-14T07:00:00',
  finishedAt: '2026-12-14T07:01:00',
  readCount: 10,
  newCount: 0,
  updatedCount: 0,
  deactivatedCount: 0,
  overflow: false,
  message: null,
  ...overrides,
})

describe('Hoje', () => {
  it('sem perfil nem habilidades, mostra os primeiros passos', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([]),
      'GET /api/users/me/applications': () => json([]),
      'GET /api/users/me/skills': () => json([]),
      'GET /api/sync/runs': () => json(page([])),
    })
    renderApp('/')
    const steps = await screen.findByRole('region', { name: 'Para começar' })
    expect(within(steps).getByRole('link', { name: 'Crie um perfil' })).toHaveAttribute(
      'href',
      '/perfis?perfil=novo',
    )
    expect(screen.getByText('Nenhuma busca feita ainda.')).toBeInTheDocument()
  })

  it('junta as melhores vagas dos perfis e resume as candidaturas', async () => {
    const recent = new Date()
    const today = `${recent.getFullYear()}-${String(recent.getMonth() + 1).padStart(2, '0')}-${String(recent.getDate()).padStart(2, '0')}T08:00:00`
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([backendProfile]),
      'GET /api/profiles/10/technologies': () =>
        json([{ technologyId: 1, name: 'Spring', requirement: 'PREFERRED', weight: 4 }]),
      'GET /api/profiles/10/jobs': () =>
        json(
          page([
            match(job(1, { title: 'Nova e boa', publishedAt: today }), 4),
            match(job(2, { title: 'Antiga', publishedAt: '2026-01-01T08:00:00' }), 4),
          ]),
        ),
      'GET /api/users/me/applications': () =>
        json([
          {
            jobId: 5,
            jobTitle: 'Dev Java',
            company: 'Acme',
            status: 'INTERVIEW',
            appliedAt: null,
            notes: null,
            updatedAt: today,
          },
        ]),
      'GET /api/users/me/skills': () => json([{ technologyId: 1, name: 'Java', level: 'BASIC' }]),
      'GET /api/sync/runs': () => json(page([run({ newCount: 3 })])),
    })
    renderApp('/')

    const news = await screen.findByRole('region', { name: 'Novas para você' })
    expect(await within(news).findByRole('link', { name: /Nova e boa/ })).toHaveAttribute(
      'href',
      '/vagas?perfil=10&vaga=1',
    )
    expect(within(news).queryByText('Antiga')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Entrevista: Dev Java/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /1\s*entrevista/ })).toBeInTheDocument()
    expect(screen.getByText(/3 novas/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Para começar' })).not.toBeInTheDocument()
  })

  it('busca vagas e mostra o resultado quando a rodada termina', async () => {
    let runs: SyncRun[] = []
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([]),
      'GET /api/users/me/applications': () => json([]),
      'GET /api/users/me/skills': () => json([]),
      'GET /api/sync/runs': () => json(page(runs)),
      'POST /api/sync': () => {
        runs = [run({ id: 7, newCount: 2, status: 'SUCCEEDED' })]
        return json({
          runs: [run({ id: 7, status: 'RUNNING' })],
          disabledSources: ['MEU_PADRINHO', 'FREEHIRE'],
        })
      },
    })
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar agora' }))
    expect(await screen.findByText(/2 vagas novas/)).toBeInTheDocument()
    expect(screen.getByText('Desligadas no back: Meu Padrinho, freehire.')).toBeInTheDocument()
  })

  it.each<[string, object, boolean]>([
    ['ADMIN', { ...davi, role: 'ADMIN' }, true],
    ['USER', { ...davi, role: 'USER' }, false],
    ['resposta sem papel', { ...davi, role: undefined }, false],
  ])('%s: mostra a busca de vagas? (terceiro valor)', async (_, user, visible) => {
    stubApi({
      'GET /api/users/me': () => json(user),
      'GET /api/profiles': () => json([backendProfile]),
      'GET /api/profiles/10/technologies': () => json([]),
      'GET /api/profiles/10/jobs': () => json(page([])),
      'GET /api/users/me/applications': () => json([]),
      'GET /api/users/me/skills': () => json([]),
      'GET /api/sync/runs': () => json(page([])),
    })
    renderApp('/')
    expect(await screen.findByText(/Nenhuma vaga combina/)).toHaveTextContent(
      visible ? 'Busque vagas novas aqui ao lado.' : 'Volte mais tarde ou afrouxe um filtro',
    )
    expect(screen.queryAllByRole('button', { name: 'Buscar agora' })).toHaveLength(visible ? 1 : 0)
    expect(screen.queryAllByText(/Busque vagas/)).toHaveLength(visible ? 2 : 0)
    // O andamento das buscas continua visível para todos.
    expect(await screen.findByText('Nenhuma busca feita ainda.')).toBeInTheDocument()
  })

  it('explica quando não dá para buscar (409)', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([]),
      'GET /api/users/me/applications': () => json([]),
      'GET /api/users/me/skills': () => json([]),
      'GET /api/sync/runs': () => json(page([])),
      'POST /api/sync': () => json({}, 409),
    })
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar agora' }))
    expect(await screen.findByText(/nenhuma fonte de vagas está ligada/)).toBeInTheDocument()
  })
})
