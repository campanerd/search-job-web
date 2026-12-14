import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, describeError, request, send } from './http'

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('request', () => {
  it('chama /api com a query sem valores vazios e devolve o JSON', async () => {
    const fetchMock = stubFetch(Response.json([{ id: 1 }]))
    const data = await request<{ id: number }[]>('GET', '/users', {
      query: { page: 0, size: 20, term: '', userId: undefined },
    })
    expect(data).toEqual([{ id: 1 }])
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/users?page=0&size=20',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('envia o corpo como JSON', async () => {
    const fetchMock = stubFetch(Response.json({ id: 7 }, { status: 201 }))
    await request('POST', '/users', { body: { name: 'Davi' } })
    const init = fetchMock.mock.calls[0]?.[1]
    expect(init?.body).toBe('{"name":"Davi"}')
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
  })

  it('transforma resposta de erro em ApiError com a mensagem do servidor', async () => {
    stubFetch(Response.json({ detail: 'A IA está desligada.' }, { status: 503 }))
    await expect(send('POST', '/jobs/1/analysis')).rejects.toMatchObject({
      status: 503,
      serverMessage: 'A IA está desligada.',
    })
  })

  it('servidor fora do ar vira ApiError com código 0', async () => {
    stubFetch(new TypeError('Failed to fetch'))
    await expect(request('GET', '/users')).rejects.toMatchObject({ status: 0 })
  })
})

describe('describeError', () => {
  it('explica em português quando o servidor não responde', () => {
    expect(describeError(new ApiError(0, null))).toMatch(/back está no ar/)
  })

  it('usa o texto da tela quando há um para aquele código', () => {
    expect(describeError(new ApiError(409, 'Conflict'), { 409: 'Nome repetido.' })).toBe(
      'Nome repetido.',
    )
  })

  it('em 429 e 503 prefere a explicação do servidor', () => {
    expect(describeError(new ApiError(429, 'Cota diária esgotada.'))).toBe('Cota diária esgotada.')
  })

  it('tem mensagens padrão por código e para erro do servidor', () => {
    expect(describeError(new ApiError(404, 'Not Found'))).toMatch(/Não encontramos/)
    expect(describeError(new ApiError(500, null))).toMatch(/Erro inesperado/)
    expect(describeError(new Error('qualquer'))).toBe('Algo deu errado. Tente de novo.')
  })
})
