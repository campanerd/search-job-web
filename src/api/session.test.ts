import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { request } from './http'
import { getAccessToken, onSessionLost, setAccessToken } from './session'

type Reply = () => Response | Promise<Response>

function stubFetch(routes: Record<string, Reply>) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`
    const reply = routes[key]
    if (!reply) throw new Error(`Chamada inesperada: ${key}`)
    return reply()
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const bearerOf = (fetchMock: ReturnType<typeof stubFetch>, index: number) =>
  (fetchMock.mock.calls[index]?.[1]?.headers as Record<string, string> | undefined)?.Authorization

beforeEach(() => setAccessToken('velho'))
afterEach(() => vi.unstubAllGlobals())

describe('sessão e renovação do token', () => {
  it('manda o token de acesso no cabeçalho Authorization', async () => {
    const fetchMock = stubFetch({ 'GET /api/ping': () => Response.json({ ok: true }) })
    await request('GET', '/ping')
    expect(bearerOf(fetchMock, 0)).toBe('Bearer velho')
  })

  it('token vencido (401): renova uma vez e repete a chamada com o token novo', async () => {
    let pings = 0
    const fetchMock = stubFetch({
      'GET /api/ping': () => {
        pings += 1
        return pings === 1 ? Response.json({}, { status: 401 }) : Response.json({ ok: true })
      },
      'POST /api/auth/refresh': () => Response.json({ accessToken: 'novo' }),
    })

    await expect(request('GET', '/ping')).resolves.toEqual({ ok: true })
    expect(getAccessToken()).toBe('novo')
    expect(bearerOf(fetchMock, 2)).toBe('Bearer novo')
  })

  it('várias chamadas vencidas ao mesmo tempo dividem uma única renovação', async () => {
    const stale = new Set<string>()
    const fetchMock = stubFetch({
      'GET /api/a': () =>
        stale.has('a')
          ? Response.json({ ok: 'a' })
          : (stale.add('a'), Response.json({}, { status: 401 })),
      'GET /api/b': () =>
        stale.has('b')
          ? Response.json({ ok: 'b' })
          : (stale.add('b'), Response.json({}, { status: 401 })),
      'POST /api/auth/refresh': async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
        return Response.json({ accessToken: 'novo' })
      },
    })

    await Promise.all([request('GET', '/a'), request('GET', '/b')])
    const refreshes = fetchMock.mock.calls.filter(
      ([input]) => String(input) === '/api/auth/refresh',
    )
    expect(refreshes).toHaveLength(1)
  })

  it('renovação recusada: avisa que a sessão acabou e devolve o 401', async () => {
    stubFetch({
      'GET /api/ping': () => Response.json({}, { status: 401 }),
      'POST /api/auth/refresh': () => Response.json({}, { status: 401 }),
    })
    const lost = vi.fn<() => void>()
    const stop = onSessionLost(lost)

    await expect(request('GET', '/ping')).rejects.toMatchObject({ status: 401 })
    expect(lost).toHaveBeenCalledOnce()
    expect(getAccessToken()).toBeNull()
    stop()
  })

  it('o 401 do login não tenta renovar: é a resposta ao e-mail ou senha errados', async () => {
    const fetchMock = stubFetch({
      'POST /api/auth/login': () => Response.json({}, { status: 401 }),
    })
    await expect(
      request('POST', '/auth/login', { body: { email: 'a@b.c', password: 'x' } }),
    ).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
