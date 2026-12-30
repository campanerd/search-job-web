import { IconRefresh } from '@tabler/icons-react'
import { SOURCES } from '../api/catalog'
import { describeError } from '../api/http'
import { canSync } from '../api/users'
import { useCurrentUser } from '../state/userContext'
import { Button } from '../ui/Button'
import styles from './SyncButton.module.css'
import { useSync } from './useSync'

const CONFLICT =
  'Não deu para buscar agora: já tem uma busca rodando, ou nenhuma fonte de vagas está ligada no back.'

export interface SyncButtonProps {
  /** Perfis a buscar; sem eles, todos. */
  profileIds?: number[]
  label?: string
}

/** "Buscar vagas novas" com o andamento e o resultado logo ao lado. Para USER, não aparece. */
export function SyncButton({ profileIds, label = 'Buscar vagas novas' }: SyncButtonProps) {
  const user = useCurrentUser()
  const sync = useSync()
  const failed = sync.runs.filter((run) => run.status === 'FAILED')
  const newCount = sync.runs.reduce((sum, run) => sum + run.newCount, 0)
  const updatedCount = sync.runs.reduce((sum, run) => sum + run.updatedCount, 0)

  if (!canSync(user)) return null

  return (
    <div className={styles.wrapper}>
      <Button
        icon={<IconRefresh size={18} className={sync.busy ? styles.spin : undefined} />}
        disabled={sync.busy}
        onClick={() => sync.start(profileIds)}
      >
        {sync.busy ? 'Buscando…' : label}
      </Button>
      <output className={styles.status} aria-live="polite">
        {sync.error !== null && (
          <span className={styles.error}>{describeError(sync.error, { 409: CONFLICT })}</span>
        )}
        {sync.busy && sync.runs.length > 0 && (
          <span>Consultando {sync.runs.map((run) => SOURCES[run.source]).join(', ')}…</span>
        )}
        {sync.finished && (
          <span>
            {newCount === 0
              ? 'Nenhuma vaga nova desta vez.'
              : `${newCount} ${newCount === 1 ? 'vaga nova' : 'vagas novas'}`}
            {updatedCount > 0 && `, ${updatedCount} atualizadas`}
            {newCount > 0 && '.'}
            {sync.runs.some((run) => run.overflow) &&
              ' Algumas fontes tinham mais vagas do que coube: busque de novo mais tarde.'}
          </span>
        )}
        {sync.finished &&
          failed.map((run) => (
            <span key={run.id} className={styles.error}>
              {SOURCES[run.source]} falhou{run.message ? `: ${run.message}` : '.'}
            </span>
          ))}
        {sync.finished && sync.disabledSources.length > 0 && (
          <span className={styles.muted}>
            Desligadas no back: {sync.disabledSources.map((source) => SOURCES[source]).join(', ')}.
          </span>
        )}
      </output>
    </div>
  )
}
