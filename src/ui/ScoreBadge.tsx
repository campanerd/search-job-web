import styles from './ScoreBadge.module.css'

type FitTier = 'great' | 'good' | 'low'

const TIER_LABELS: Record<FitTier, string> = {
  great: 'ótimo',
  good: 'bom',
  low: 'fraco',
}

/** Faixas da nota de encaixe (0 a 100): 75 ou mais é ótimo, 50 a 74 é bom, abaixo é fraco. */
function fitTier(score: number): FitTier {
  if (score >= 75) return 'great'
  if (score >= 50) return 'good'
  return 'low'
}

export interface ScoreBadgeProps {
  /** Nota de 0 a 100; `null` quando a vaga ainda não tem nota. */
  score: number | null
  size?: 'sm' | 'md' | 'lg'
  /** Mostra a palavra (ótimo, bom, fraco) embaixo do selo. */
  showLabel?: boolean
}

/** Selo redondo com a nota de encaixe da vaga, colorido pela faixa. */
export function ScoreBadge({ score, size = 'md', showLabel = false }: ScoreBadgeProps) {
  if (score === null || Number.isNaN(score)) {
    return (
      <span className={styles.wrapper}>
        <span className={`${styles.badge} ${styles[size]} ${styles.none}`} aria-hidden="true">
          –
        </span>
        <span className="visually-hidden">Sem nota</span>
      </span>
    )
  }
  const value = Math.round(Math.min(100, Math.max(0, score)))
  const tier = fitTier(value)
  const label = TIER_LABELS[tier]
  return (
    <span className={styles.wrapper}>
      <span className={`${styles.badge} ${styles[size]} ${styles[tier]}`} aria-hidden="true">
        {value}
      </span>
      <span className="visually-hidden">{`Encaixe ${value} de 100, ${label}`}</span>
      {showLabel && (
        <span className={`${styles.label} ${styles[`${tier}Label`]}`} aria-hidden="true">
          {label}
        </span>
      )}
    </span>
  )
}
