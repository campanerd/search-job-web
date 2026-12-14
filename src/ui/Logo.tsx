import styles from './Logo.module.css'

export interface LogoProps {
  /** Tamanho do símbolo em px. */
  size?: number
  /** Mostra o nome "rumo." ao lado do símbolo. */
  withWordmark?: boolean
}

/** Símbolo do rumo: bússola com a agulha amarela (o norte) e coral (a origem). */
export function Logo({ size = 32, withWordmark = false }: LogoProps) {
  const symbol = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 52 52"
      aria-hidden={withWordmark ? 'true' : undefined}
      role={withWordmark ? undefined : 'img'}
      aria-label={withWordmark ? undefined : 'rumo'}
      focusable="false"
    >
      <circle cx="26" cy="26" r="24" fill="#FFF8EC" stroke="#1B1B3A" strokeWidth="2" />
      <circle
        cx="26"
        cy="26"
        r="17"
        fill="none"
        stroke="#1B1B3A"
        strokeOpacity="0.15"
        strokeWidth="2"
        strokeDasharray="2 5"
      />
      <path
        d="M26 26 L37 15 L30 29 Z"
        fill="#FFC83D"
        stroke="#1B1B3A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M26 26 L15 37 L22 23 Z"
        fill="#FF7A59"
        stroke="#1B1B3A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="26" r="3" fill="#1B1B3A" />
    </svg>
  )
  if (!withWordmark) {
    return symbol
  }
  return (
    <span className={styles.logo}>
      {symbol}
      <span className={styles.wordmark}>
        rumo<span className={styles.wordmarkDot}>.</span>
      </span>
    </span>
  )
}
