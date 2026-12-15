import type { ReactNode } from 'react'
import styles from './Chip.module.css'

export type ChipTone = 'neutral' | 'new' | 'highlight' | 'ai' | 'good' | 'muted'

export interface ChipProps {
  tone?: ChipTone
  icon?: ReactNode
  children: ReactNode
  title?: string
}

/** Etiqueta curta de informação (nível, modalidade, "nova"...). Não é clicável. */
export function Chip({ tone = 'neutral', icon, children, title }: ChipProps) {
  return (
    <span className={`${styles.chip} ${styles[tone]}`} title={title}>
      {icon}
      {children}
    </span>
  )
}
