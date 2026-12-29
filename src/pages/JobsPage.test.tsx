import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Application } from '../api/applications'
import type { JobDetail } from '../api/jobs'
import { bodiesOf, davi, json, page, renderApp, stubApi } from '../test/app'
import { backendProfile, job, match } from '../test/fixtures'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

const first = job(1, { title: 'Dev Java Júnior', company: 'Acme' })
const second = job(2, { title: 'Back-end Kotlin', company: 'Beta' })

function detail(base = first, extra: Partial<JobDetail> = {}): JobDetail {
  return { ...base, technologies: ['Java', 'Docker'], siteLink: null, ...extra }
}

function baseRoutes(applications: Application[] = []) {
  return {
    'GET /api/users/me': () => json(davi),
    'GET /api/profiles': () => json([backendProfile]),
    'GET /api/profiles/10/technologies': () =>
      json([
        { technologyId: 1, name: 'Spring', requirement: 'PREFERRED', weight: 4 },
        { technologyId: 2, name: 'Docker', requirement: 'PREFERRED', weight: 4 },
      ]),
    'GET /api/profiles/10/jobs': () =>
      json(
        page([
          match(first, 8, { matchedPreferred: ['Docker', 'Spring'] }),
          match(second, 4, { unknownFields: ['city'] }),
        ]),
      ),
    'GET /api/users/me/applications': () => json(applications),
    'GET /api/users/me/skills': () => json([{ technologyId: 1, name: 'java', level: 'BASIC' }]),
    'GET /api/jobs/1': () => json(detail()),
    'GET /api/jobs/2': () => json(detail(second, { technologies: [] })),
    'GET /api/jobs/1/analysis': () => json({ detail: 'ainda não' }, 404),
    'GET /api/jobs/2/analysis': () => json({ detail: 'ainda não' }, 404),
    'GET /api/users/me/jobs/1/answers': () => json([]),
    'GET /api/users/me/jobs/2/answers': () => json([]),
  }
}

describe('Vagas', () => {
  it('lista as vagas do perfil com o encaixe e abre a primeira ao lado', async () => {
    stubApi(baseRoutes())
    renderApp('/vagas')

    const list = await screen.findByRole('region', { name: 'Lista de vagas' })
    const rows = await within(list).findAllByRole('button', { name: /Dev Java|Back-end Kotlin/ })
    expect(rows[0]).toHaveTextContent('Encaixe 100 de 100')
    expect(rows[1]).toHaveTextContent('Encaixe 50 de 100')
    expect(within(list).getByText('2 vagas')).toBeInTheDocument()

    const article = await screen.findByRole('article', { name: 'Dev Java Júnior' })
    // "java" está nas habilidades (sem diferenciar maiúsculas); Docker não.
    expect(within(article).getByTitle('Java: você tem')).toBeInTheDocument()
    expect(within(article).getByTitle('Docker: falta')).toBeInTheDocument()
    expect(within(article).getByRole('link', { name: /Candidatar-se/ })).toHaveAttribute(
      'href',
      'https://exemplo.test/candidatura',
    )
  })

  it('ordena pelas mais recentes, guarda na URL e recomeça da primeira página', async () => {
    const third = job(3, { title: 'Dev Go' })
    const byPage = (items: ReturnType<typeof match>[], index: number) => ({
      ...page(items),
      page: index,
      totalItems: 3,
      totalPages: 2,
    })
    const fetchMock = stubApi({
      ...baseRoutes(),
      'GET /api/jobs/3': () => json(detail(third)),
      'GET /api/jobs/3/analysis': () => json({ detail: 'ainda não' }, 404),
      'GET /api/users/me/jobs/3/answers': () => json([]),
      'GET /api/profiles/10/jobs': (_, url) => {
        const newest = url.searchParams.get('sort') === 'NEWEST'
        const [one, two, last] = newest ? [third, second, first] : [first, second, third]
        return json(
          url.searchParams.get('page') === '0'
            ? byPage([match(one, 4), match(two, 4)], 0)
            : byPage([match(last, 4)], 1),
        )
      },
    })
    const jobCalls = () =>
      fetchMock.mock.calls
        .map(([input]) => String(input))
        .filter((url) => url.startsWith('/api/profiles/10/jobs'))
    const titles = () =>
      within(screen.getByRole('region', { name: 'Lista de vagas' }))
        .getAllByRole('button', { name: /Dev Java|Kotlin|Dev Go/ })
        .map((row) => /Dev Java|Kotlin|Dev Go/.exec(row.textContent ?? '')?.[0])
    renderApp('/vagas?perfil=10&vaga=2')

    const order = await screen.findByLabelText('Ordem')
    expect(order).toHaveValue('SCORE')
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais vagas' }))
    await waitFor(() => expect(titles()).toEqual(['Dev Java', 'Kotlin', 'Dev Go']))

    await userEvent.selectOptions(order, 'Mais recentes')
    await waitFor(() => expect(titles()).toEqual(['Dev Go', 'Kotlin']))
    expect(await screen.findByRole('article', { name: 'Dev Go' })).toBeInTheDocument()
    expect(screen.getByText(/das mais novas para as mais antigas/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: backendProfile.name })).toHaveAttribute(
      'href',
      '/vagas?perfil=10&ordem=recentes',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais vagas' }))
    await waitFor(() => expect(titles()).toEqual(['Dev Go', 'Kotlin', 'Dev Java']))
    // Abrir uma vaga não perde a ordem.
    await userEvent.click(screen.getByRole('button', { name: /Kotlin/ }))
    expect(screen.getByLabelText('Ordem')).toHaveValue('NEWEST')
    expect(jobCalls()).toEqual([
      '/api/profiles/10/jobs?sort=SCORE&page=0&size=30',
      '/api/profiles/10/jobs?sort=SCORE&page=1&size=30',
      '/api/profiles/10/jobs?sort=NEWEST&page=0&size=30',
      '/api/profiles/10/jobs?sort=NEWEST&page=1&size=30',
    ])
  })

  it('abre já nas mais recentes quando a URL pede', async () => {
    const fetchMock = stubApi(baseRoutes())
    renderApp('/vagas?perfil=10&ordem=recentes')
    expect(await screen.findByLabelText('Ordem')).toHaveValue('NEWEST')
    expect(
      fetchMock.mock.calls.some(([input]) => String(input).includes('/jobs?sort=NEWEST&page=0')),
    ).toBe(true)
  })

  it('troca o detalhe ao escolher outra vaga e avisa o que a vaga não informa', async () => {
    stubApi(baseRoutes())
    renderApp('/vagas')
    await userEvent.click(await screen.findByRole('button', { name: /Back-end Kotlin/ }))
    const article = await screen.findByRole('article', { name: 'Back-end Kotlin' })
    expect(within(article).getByText(/A vaga não informa: cidade/)).toBeInTheDocument()
    expect(within(article).getByText(/não informou as tecnologias/)).toBeInTheDocument()
  })

  it('salva a vaga pela situação e mostra no quadro da lista', async () => {
    let applications: Application[] = []
    const fetchMock = stubApi({
      ...baseRoutes(),
      'GET /api/users/me/applications': () => json(applications),
      'PUT /api/users/me/applications/1': () => {
        applications = [
          {
            jobId: 1,
            jobTitle: first.title,
            company: 'Acme',
            status: 'SAVED',
            appliedAt: null,
            notes: null,
            updatedAt: '2026-12-14T10:00:00',
          },
        ]
        return json(applications[0])
      },
    })
    renderApp('/vagas')
    await userEvent.selectOptions(await screen.findByLabelText('Situação'), 'Salva')
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me/applications/1')).toEqual([
      { status: 'SAVED', notes: null },
    ])
    const row = await screen.findByRole('button', { name: /Dev Java/ })
    expect(await within(row).findByText('Salva')).toBeInTheDocument()
  })

  it('mostra a descrição em HTML como texto, sem executar nada', async () => {
    stubApi({
      ...baseRoutes(),
      'GET /api/jobs/1': () =>
        json(detail(first, { description: '<p>Venha</p><img src=x onerror="alert(1)">' })),
    })
    const { container } = renderApp('/vagas')
    expect(await screen.findByText('Venha')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('pede a análise da IA e mostra o que você tem e o que falta', async () => {
    stubApi({
      ...baseRoutes(),
      'POST /api/jobs/1/analysis': () =>
        json({
          jobId: 1,
          model: 'modelo',
          analyzedAt: '2026-12-14T10:00:00',
          cached: false,
          counts: { have: 1, missing: 1, unknown: 0 },
          requirements: [
            { name: 'Java', kind: 'TECHNOLOGY', required: true, status: 'HAVE', level: 'BASIC' },
            { name: 'Inglês', kind: 'LANGUAGE', required: false, status: 'MISSING', level: null },
          ],
        }),
    })
    renderApp('/vagas')
    await userEvent.click(await screen.findByRole('button', { name: 'Analisar com IA' }))
    const section = await screen.findByRole('region', { name: 'O que a vaga pede' })
    expect(await within(section).findByTitle('Inglês: falta')).toBeInTheDocument()
    expect(within(section).getByText('obrigatório')).toBeInTheDocument()
    expect(within(section).getByText('seu nível: Básico')).toBeInTheDocument()
  })

  it('perfil sem vagas sugere buscar ou ajustar o perfil', async () => {
    stubApi({ ...baseRoutes(), 'GET /api/profiles/10/jobs': () => json(page([])) })
    renderApp('/vagas')
    expect(
      await screen.findByText('Nenhuma vaga passou nos filtros deste perfil'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ajustar o perfil' })).toHaveAttribute(
      'href',
      '/perfis?perfil=10',
    )
  })

  it('mostra a busca de vagas para DEV, no topo e no estado vazio', async () => {
    stubApi({ ...baseRoutes(), 'GET /api/profiles/10/jobs': () => json(page([])) })
    renderApp('/vagas')
    expect(await screen.findByText(/Busque vagas novas nas fontes ligadas/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Buscar vagas novas' })).toHaveLength(2)
  })

  it('USER não vê a busca de vagas nem texto que mande usá-la', async () => {
    stubApi({
      ...baseRoutes(),
      'GET /api/users/me': () => json({ ...davi, role: 'USER' }),
      'GET /api/profiles/10/jobs': () => json(page([])),
      'GET /api/jobs': () => json(page([])),
    })
    renderApp('/vagas')
    expect(await screen.findByText(/^Afrouxe um filtro/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Buscar/ })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Todas as vagas' }))
    expect(await screen.findByText(/Volte mais tarde/)).toBeInTheDocument()
    expect(screen.queryByText(/Buscar vagas novas/)).not.toBeInTheDocument()
  })

  it('em "Todas as vagas" filtra pelo título', async () => {
    const fetchMock = stubApi({
      ...baseRoutes(),
      'GET /api/jobs': (_, url) =>
        json(page(url.searchParams.get('title') === 'kotlin' ? [second] : [first, second])),
    })
    renderApp('/vagas?perfil=todas')
    expect(await screen.findByText('2 vagas')).toBeInTheDocument()
    expect(screen.queryByLabelText('Ordem')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Título'), 'kotlin')
    expect(await screen.findByText('1 vaga')).toBeInTheDocument()
    const lastCall = fetchMock.mock.calls
      .map(([input]) => String(input))
      .filter((u) => u.startsWith('/api/jobs?'))
      .pop()
    expect(lastCall).toContain('title=kotlin')
  })
})
