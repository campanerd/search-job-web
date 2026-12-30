import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Profile } from '../api/profiles'
import { bodiesOf, davi, json, renderApp, stubApi } from '../test/app'
import { backendProfile } from '../test/fixtures'

afterEach(() => vi.unstubAllGlobals())

const SUGGEST = '/api/users/me/resume/suggest'
const pdf = (size = 20, name = 'curriculo.pdf', type = 'application/pdf') =>
  new File(['x'.repeat(size)], name, { type })

const suggestion = {
  level: 'JUNIOR',
  area: 'BACKEND',
  workMode: null,
  contractType: null,
  technologies: [
    { name: 'Java', requirement: 'PREFERRED', technologyId: 1 },
    { name: 'Docker', requirement: 'PREFERRED', technologyId: null },
  ],
  summary: 'Estudante de ADS com projetos em Java.',
}

function routes(about: string | null = null) {
  let profiles: Profile[] = []
  return {
    'GET /api/users/me': () => json({ ...davi, about }),
    'GET /api/profiles': () => json(profiles),
    'POST /api/users/me/resume/suggest': () => json(suggestion),
    'POST /api/profiles': () => {
      profiles = [{ ...backendProfile, id: 11 }]
      return json(profiles[0], 201)
    },
    'PUT /api/profiles/11/technologies': (body: unknown) => json(body),
    'GET /api/profiles/11/technologies': () => json([]),
    'PUT /api/users/me': (body: unknown) => json({ ...davi, ...(body as object) }),
  }
}

const read = () => userEvent.click(screen.getByRole('button', { name: 'Ler com IA' }))

describe('Currículo no perfil novo', () => {
  it('avisa sobre a IA antes, manda o PDF e só preenche o formulário', async () => {
    const fetchMock = stubApi(routes())
    renderApp('/perfis?perfil=novo')
    const field = await screen.findByLabelText('Currículo em PDF')
    expect(screen.getByText(/lido por uma IA, que é um serviço externo/)).toHaveTextContent(
      /tira os seus contatos.*O arquivo não é guardado/,
    )
    expect(screen.getByRole('button', { name: 'Ler com IA' })).toBeDisabled()

    await userEvent.upload(field, pdf())
    expect(screen.queryByLabelText('Ou cole o texto do currículo')).not.toBeInTheDocument()
    await read()

    expect(await screen.findByText(/A IA preencheu o formulário/)).toBeInTheDocument()
    expect(screen.getByLabelText('Nível')).toHaveValue('JUNIOR')
    expect(screen.getByLabelText('Área')).toHaveValue('BACKEND')
    expect(screen.getByLabelText('Como conta Docker')).toHaveValue('PREFERRED')
    expect(screen.getByLabelText<HTMLInputElement>('Currículo em PDF').files).toHaveLength(0)

    const sent = fetchMock.mock.calls.find(([url]) => url === SUGGEST)?.[1]
    const form = sent?.body
    expect(form instanceof FormData && form.get('file')).toMatchObject({ name: 'curriculo.pdf' })
    // O navegador é quem escreve o Content-Type, com o separador das partes.
    expect(sent?.headers).not.toHaveProperty('Content-Type')
    expect(bodiesOf(fetchMock, 'POST', '/api/profiles')).toEqual([])
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me')).toEqual([])
  })

  it('manda o texto colado e, sem marcar, o resumo não vai para o "sobre"', async () => {
    const fetchMock = stubApi(routes())
    renderApp('/perfis?perfil=novo')
    await userEvent.type(await screen.findByLabelText('Ou cole o texto do currículo'), ' Sei Java ')
    await read()
    expect(await screen.findByLabelText(/Usar este resumo/)).not.toBeChecked()
    expect(screen.getByLabelText('Ou cole o texto do currículo')).toHaveValue('')
    expect(bodiesOf(fetchMock, 'POST', SUGGEST)).toEqual([{ text: 'Sei Java' }])

    await userEvent.type(screen.getByLabelText('Nome do perfil'), 'Java')
    await userEvent.click(screen.getByRole('button', { name: 'Tirar Docker' }))
    await userEvent.click(screen.getByRole('button', { name: 'Criar perfil' }))
    await waitFor(() => expect(screen.getByText('Perfil salvo.')).toBeInTheDocument())
    expect(bodiesOf(fetchMock, 'POST', '/api/profiles')[0]).toMatchObject({
      name: 'Java',
      level: 'JUNIOR',
    })
    expect(bodiesOf(fetchMock, 'PUT', '/api/profiles/11/technologies')[0]).toEqual([
      { name: 'Java', requirement: 'PREFERRED', weight: 5 },
    ])
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me')).toEqual([])
  })

  it('marcando, o resumo troca o "sobre" ao salvar; se falhar, o perfil continua salvo', async () => {
    const fetchMock = stubApi({
      ...routes('Texto antigo'),
      'PUT /api/users/me': () => json({}, 500),
    })
    renderApp('/perfis?perfil=novo')
    await userEvent.type(await screen.findByLabelText('Ou cole o texto do currículo'), 'Java')
    await read()
    await userEvent.click(await screen.findByLabelText(/Usar este resumo.*substitui o texto atual/))
    await userEvent.type(screen.getByLabelText('Nome do perfil'), 'Java')
    await userEvent.click(screen.getByRole('button', { name: 'Criar perfil' }))

    expect(await screen.findByText(/Perfil salvo, mas o texto sobre você não/)).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'PUT', '/api/users/me')).toEqual([
      { name: 'Davi', about: suggestion.summary },
    ])
    expect(bodiesOf(fetchMock, 'POST', '/api/profiles')).toHaveLength(1)
  })

  it('recusa arquivo grande ou que não é PDF sem chamar o servidor', async () => {
    const fetchMock = stubApi(routes())
    renderApp('/perfis?perfil=novo')
    const user = userEvent.setup({ applyAccept: false })
    const field = await screen.findByLabelText('Currículo em PDF')
    await user.upload(field, pdf(10, 'curriculo.docx', 'application/msword'))
    expect(screen.getByText('Escolha um arquivo PDF, ou cole o texto.')).toBeInTheDocument()
    await user.upload(field, pdf(5 * 1024 * 1024 + 1))
    expect(screen.getByText('O arquivo passa do limite de 5 MB.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ler com IA' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Tirar o arquivo' }))
    expect(screen.getByLabelText('Ou cole o texto do currículo')).toBeInTheDocument()
    expect(bodiesOf(fetchMock, 'POST', SUGGEST)).toEqual([])
  })

  it.each<[number, string | undefined, string]>([
    [422, 'Este PDF não tem texto.', 'Este PDF não tem texto.'],
    [413, undefined, 'O arquivo passa do limite de 5 MB.'],
    [429, 'Você já usou a IA 20 vezes hoje.', 'Você já usou a IA 20 vezes hoje.'],
    [502, 'bad gateway', 'A IA não respondeu como devia.'],
    [503, 'A IA está desligada.', 'A IA está desligada.'],
  ])('explica a recusa %i e mantém o que a pessoa escreveu', async (status, detail, message) => {
    stubApi({ ...routes(), 'POST /api/users/me/resume/suggest': () => json({ detail }, status) })
    renderApp('/perfis?perfil=novo')
    await userEvent.type(await screen.findByLabelText('Ou cole o texto do currículo'), 'Java')
    await read()
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('Ou cole o texto do currículo')).toHaveValue('Java')
  })

  it('não aparece ao editar um perfil que já existe', async () => {
    stubApi({
      'GET /api/users/me': () => json(davi),
      'GET /api/profiles': () => json([backendProfile]),
      'GET /api/profiles/10/technologies': () => json([]),
    })
    renderApp('/perfis')
    expect(await screen.findByLabelText('Nome do perfil')).toHaveValue(backendProfile.name)
    expect(screen.queryByLabelText('Currículo em PDF')).not.toBeInTheDocument()
  })
})
