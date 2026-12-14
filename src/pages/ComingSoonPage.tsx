import { IconArrowLeft } from '@tabler/icons-react'
import { useNavigate } from 'react-router'
import { Button } from '../ui/Button'
import styles from './Page.module.css'

export interface ComingSoonPageProps {
  title: string
  /** O que a tela vai mostrar, em uma frase. */
  description: string
}

/** Lugar reservado de uma tela que ainda vai ser feita. */
export function ComingSoonPage({ title, description }: ComingSoonPageProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.lead}>{description}</p>
      </header>
      <div className={styles.empty}>
        <p>Esta tela está sendo desenhada e chega nas próximas versões.</p>
      </div>
    </div>
  )
}

/** Endereço que não existe. */
export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Página não encontrada</h1>
        <p className={styles.lead}>Esse endereço não existe no rumo.</p>
      </header>
      <div>
        <Button variant="primary" icon={<IconArrowLeft size={18} />} onClick={() => navigate('/')}>
          Voltar para Hoje
        </Button>
      </div>
    </div>
  )
}
