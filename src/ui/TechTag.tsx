import { IconCheck, IconPlus, IconQuestionMark } from '@tabler/icons-react'
import styles from './TechTag.module.css'

/** Em relação ao usuário: tem a tecnologia, falta, ou a vaga não informa o bastante para saber. */
export type TechStatus = 'have' | 'missing' | 'unknown'

const STATUS: Record<TechStatus, { icon: typeof IconCheck; text: string }> = {
  have: { icon: IconCheck, text: 'você tem' },
  missing: { icon: IconPlus, text: 'falta' },
  unknown: { icon: IconQuestionMark, text: 'não informado' },
}

export interface TechTagProps {
  name: string
  status: TechStatus
}

/** Etiqueta de tecnologia. A situação vem pela cor e também pelo ícone (não só pela cor). */
export function TechTag({ name, status }: TechTagProps) {
  const { icon: Icon, text } = STATUS[status]
  return (
    <span className={`${styles.tag} ${styles[status]}`} title={`${name}: ${text}`}>
      <Icon size={12} stroke={2.5} aria-hidden="true" />
      {name}
      <span className="visually-hidden">, {text}</span>
    </span>
  )
}
