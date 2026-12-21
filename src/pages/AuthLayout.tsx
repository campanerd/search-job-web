import type { ReactNode } from 'react'
import { Logo } from '../ui/Logo'
import styles from './AuthLayout.module.css'

interface AuthLayoutProps {
  title: string
  lead: string
  children: ReactNode
  /** Linha de baixo: o link para a outra tela (entrar ou criar conta). */
  footer: ReactNode
}

/** Cartão das telas de entrada: logo, título e o formulário, sobre o fundo de azulejo. */
export function AuthLayout({ title, lead, children, footer }: AuthLayoutProps) {
  return (
    <div className={styles.screen}>
      <main className={styles.card}>
        <Logo size={48} withWordmark />
        <header className={styles.header}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.lead}>{lead}</p>
        </header>
        {children}
        <p className={styles.switch}>{footer}</p>
      </main>
    </div>
  )
}
