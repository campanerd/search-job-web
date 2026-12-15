import type { Source, SyncStatus } from './catalog'
import { request } from './http'
import type { Page } from './jobs'

/** Uma rodada de busca de vagas em uma fonte. */
export interface SyncRun {
  id: number
  source: Source
  status: SyncStatus
  startedAt: string
  finishedAt: string | null
  readCount: number
  newCount: number
  updatedCount: number
  deactivatedCount: number
  /** A fonte tinha mais vagas novas do que coube na rodada: algumas podem ter ficado para trás. */
  overflow: boolean
  message: string | null
}

export interface SyncStart {
  runs: SyncRun[]
  /** Fontes desligadas na configuração do back (não foram consultadas). */
  disabledSources: Source[]
}

export const syncRunsKey = ['sync-runs'] as const

export const listSyncRuns = (signal?: AbortSignal) =>
  request<Page<SyncRun>>('GET', '/sync/runs', { query: { page: 0, size: 10 }, signal })

/** Busca vagas novas para os perfis dados (ou todos) nas fontes ligadas. */
export const startSync = (profileIds?: number[]) =>
  request<SyncStart>('POST', '/sync', { body: profileIds ? { profileIds } : {} })
