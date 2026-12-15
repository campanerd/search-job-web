import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { Source } from '../api/catalog'
import { listSyncRuns, startSync, syncRunsKey, type SyncRun } from '../api/sync'

export interface SyncState {
  /** Pede a busca (para os perfis dados, ou todos). */
  start: (profileIds?: number[]) => void
  /** O pedido saiu e as rodadas ainda não terminaram. */
  busy: boolean
  /** Rodadas deste pedido, como estão agora. */
  runs: SyncRun[]
  /** Fontes que o back não consultou por estarem desligadas. */
  disabledSources: Source[]
  /** Todas as rodadas deste pedido terminaram. */
  finished: boolean
  error: unknown
}

/**
 * Busca de vagas novas. O back responde na hora e busca em segundo plano; aqui acompanhamos as
 * rodadas a cada 2 s e, quando todas terminam, atualizamos as listas de vagas.
 */
export function useSync(): SyncState {
  const queryClient = useQueryClient()
  const [runIds, setRunIds] = useState<number[] | null>(null)
  const [disabledSources, setDisabledSources] = useState<Source[]>([])

  const mutation = useMutation({
    mutationFn: (profileIds?: number[]) => startSync(profileIds),
    onSuccess: (result) => {
      setRunIds(result.runs.map((run) => run.id))
      setDisabledSources(result.disabledSources)
    },
  })

  const pending = (items: SyncRun[] | undefined) =>
    runIds !== null &&
    runIds.some((id) => {
      const run = items?.find((item) => item.id === id)
      return !run || run.status === 'RUNNING'
    })

  const runsQuery = useQuery({
    queryKey: syncRunsKey,
    queryFn: ({ signal }) => listSyncRuns(signal),
    enabled: runIds !== null,
    refetchInterval: (query) => (pending(query.state.data?.items) ? 2000 : false),
  })

  const runs = (runsQuery.data?.items ?? []).filter((run) => runIds?.includes(run.id))
  const running = pending(runsQuery.data?.items)
  const finished = runIds !== null && !running && runsQuery.isSuccess

  useEffect(() => {
    if (finished) {
      void queryClient.invalidateQueries({ queryKey: ['matches'] })
      void queryClient.invalidateQueries({ queryKey: ['jobs'] })
    }
  }, [finished, queryClient])

  return {
    start: (profileIds) => mutation.mutate(profileIds),
    busy: mutation.isPending || running,
    runs,
    disabledSources,
    finished,
    error: mutation.error,
  }
}
