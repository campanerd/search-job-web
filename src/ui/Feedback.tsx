import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { describeError } from '../api/http'
import { Button } from './Button'
import styles from './Feedback.module.css'

export interface ErrorBoxProps {
  error: unknown
  onRetry?: () => void
  /** Troca a mensagem de um código HTTP nesta tela. */
  overrides?: Partial<Record<number, string>>
}

/** Erro de uma consulta, em português, com "Tentar de novo" quando faz sentido. */
export function ErrorBox({ error, onRetry, overrides }: ErrorBoxProps) {
  return (
    <div className={styles.error} role="alert">
      <IconAlertTriangle size={20} aria-hidden="true" />
      <p>{describeError(error, overrides)}</p>
      {onRetry && (
        <Button size="sm" icon={<IconRefresh size={16} />} onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}

/** Lugar vazio com o próximo passo: nunca uma tela em branco. */
export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      {icon && (
        <span className={styles.emptyIcon} aria-hidden="true">
          {icon}
        </span>
      )}
      <p className={styles.emptyTitle}>{title}</p>
      {children && <div className={styles.emptyText}>{children}</div>}
      {action}
    </div>
  )
}

/** Linhas cinza piscando enquanto os dados chegam. */
export function SkeletonList({ rows = 5, label }: { rows?: number; label: string }) {
  return (
    <ul className={styles.skeletons} aria-label={label} aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className={styles.skeleton} style={{ animationDelay: `${index * 80}ms` }} />
      ))}
    </ul>
  )
}
