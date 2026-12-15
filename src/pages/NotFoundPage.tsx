import { IconArrowLeft } from '@tabler/icons-react'
import { useNavigate } from 'react-router'
import { Button } from '../ui/Button'
import styles from './Page.module.css'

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
