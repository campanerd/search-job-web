import {
  IconAdjustments,
  IconBriefcase,
  IconLayoutKanban,
  IconSun,
  IconUser,
  IconUsers,
} from '@tabler/icons-react'
import type { CSSProperties } from 'react'
import { NavLink, Outlet } from 'react-router'
import { userColor, userInitial } from '../api/users'
import { useCurrentUser, useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { Logo } from '../ui/Logo'
import styles from './AppShell.module.css'

interface NavItem {
  to: string
  label: string
  icon: typeof IconSun
  /** Cor da área quando ela está aberta, e a do ícone sobre ela. */
  accent: string
  onAccent: string
}

/** Cada área tem a sua cor: ajuda a saber onde se está sem ler o título. */
const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Hoje',
    icon: IconSun,
    accent: 'var(--sun-400)',
    onAccent: 'var(--sun-900)',
  },
  {
    to: '/vagas',
    label: 'Vagas',
    icon: IconBriefcase,
    accent: 'var(--cobalt-200)',
    onAccent: 'var(--cobalt-800)',
  },
  {
    to: '/candidaturas',
    label: 'Candidaturas',
    icon: IconLayoutKanban,
    accent: 'var(--coral-400)',
    onAccent: 'var(--ink)',
  },
  {
    to: '/perfis',
    label: 'Perfis',
    icon: IconAdjustments,
    accent: 'var(--mint-400)',
    onAccent: 'var(--mint-900)',
  },
  {
    to: '/eu',
    label: 'Eu',
    icon: IconUser,
    accent: 'var(--lilac-400)',
    onAccent: 'var(--lilac-900)',
  },
]

/** Só no menu de quem é ADMIN. */
const ADMIN_ITEM: NavItem = {
  to: '/usuarios',
  label: 'Usuários',
  icon: IconUsers,
  accent: 'var(--sand-100)',
  onAccent: 'var(--sand-800)',
}

/**
 * Moldura de todas as telas: fundo cobalto com padrão de azulejo, menu só com ícones
 * (o nome aparece ao passar o mouse ou focar) e o painel creme com o conteúdo.
 * Em telas estreitas o menu vira uma barra embaixo.
 */
export function AppShell() {
  const user = useCurrentUser()
  const { signOut, notice, dismissNotice } = useUserContext()
  const items = user.role === 'ADMIN' ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#conteudo">
        Pular para o conteúdo
      </a>
      <nav className={styles.nav} aria-label="Principal">
        <NavLink to="/" className={styles.brand} aria-label="rumo, ir para Hoje">
          <Logo size={34} />
        </NavLink>
        <ul className={styles.navList}>
          {items.map(({ to, label, icon: Icon, accent, onAccent }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                }
                style={{ '--accent': accent, '--on-accent': onAccent } as CSSProperties}
                aria-label={label}
              >
                <Icon size={20} stroke={2} aria-hidden="true" />
                <span className={styles.tooltip} aria-hidden="true">
                  {label}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={styles.user}
          style={userColor(user.id)}
          aria-label={`${user.name}: sair`}
          onClick={() => void signOut()}
        >
          {userInitial(user.name)}
          <span className={styles.tooltip} aria-hidden="true">
            Sair
          </span>
        </button>
      </nav>
      <main id="conteudo" className={styles.panel} tabIndex={-1}>
        {notice && (
          <output className={styles.notice}>
            <span>{notice}</span>
            <Button size="sm" onClick={dismissNotice}>
              Entendi
            </Button>
          </output>
        )}
        <Outlet />
      </main>
    </div>
  )
}
