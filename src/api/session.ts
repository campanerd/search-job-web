// Sessão em memória. O token de acesso (15 min) fica só aqui: não vai para localStorage, para um
// script injetado na página não conseguir lê-lo. A sessão longa é o cookie de renovação do back
// (HttpOnly), que o JavaScript nem enxerga. Ao recarregar a página, pedimos um token novo com ele.

let accessToken: string | null = null
let refreshing: Promise<boolean> | null = null
const lostListeners = new Set<() => void>()

export const getAccessToken = () => accessToken

export const setAccessToken = (token: string | null) => {
  accessToken = token
}

/** Avisa quando a sessão acaba sem o usuário pedir (renovação recusada). Devolve como cancelar. */
export function onSessionLost(listener: () => void): () => void {
  lostListeners.add(listener)
  return () => lostListeners.delete(listener)
}

export function notifySessionLost() {
  accessToken = null
  lostListeners.forEach((listener) => listener())
}

interface TokenBody {
  accessToken: string
}

async function requestNewToken(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/refresh', { method: 'POST' })
    if (!response.ok) {
      return false
    }
    const body = (await response.json()) as TokenBody
    accessToken = body.accessToken
    return true
  } catch {
    return false
  }
}

/**
 * Troca o cookie de renovação por um token de acesso novo. O back gira o cookie a cada uso e,
 * se um cookie já usado aparecer de novo, derruba a sessão inteira. Por isso duas renovações
 * nunca podem andar juntas: na mesma aba elas dividem a mesma chamada e, entre abas, esperam
 * a vez (Web Locks), de modo que a segunda já usa o cookie novo.
 */
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshing) {
    const run = () => requestNewToken()
    const locked = navigator.locks ? navigator.locks.request('rumo-refresh', run) : run()
    refreshing = locked.finally(() => {
      refreshing = null
    })
  }
  return refreshing
}
