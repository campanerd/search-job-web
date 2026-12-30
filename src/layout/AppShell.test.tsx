import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { Role, User } from '../api/users'
import { UserContext, type UserContextValue } from '../state/userContext'
import { AppShell } from './AppShell'

const signOut = vi.fn<() => Promise<void>>(async () => {})

const user: User = {
  id: 2,
  name: 'Davi',
  about: null,
  role: 'USER',
  createdAt: '',
  updatedAt: '',
}

const userValue: Omit<UserContextValue, 'state'> = {
  selectUser: () => {},
  signIn: async () => {},
  signInWithGoogle: async () => {},
  notice: null,
  dismissNotice: () => {},
  signOut,
}

function renderShell(path = '/', role: Role = 'USER') {
  const value: UserContextValue = {
    ...userValue,
    state: { status: 'ready', user: { ...user, role } },
  }
  return render(
    <UserContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<p>tela hoje</p>} />
            <Route path="vagas" element={<p>tela vagas</p>} />
            <Route path="candidaturas" element={<p>tela candidaturas</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>,
  )
}

describe('AppShell', () => {
  it('tem um link com nome para cada área do menu', () => {
    renderShell()
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    for (const name of ['Hoje', 'Vagas', 'Candidaturas', 'Perfis', 'Eu']) {
      expect(nav).toContainElement(screen.getByRole('link', { name }))
    }
  })

  it.each<[Role, number]>([
    ['USER', 0],
    ['DEV', 0],
    ['ADMIN', 1],
  ])('%s: o item Usuários aparece %i vez(es) no menu', (role, count) => {
    renderShell('/', role)
    expect(screen.queryAllByRole('link', { name: 'Usuários' })).toHaveLength(count)
  })

  it('marca só a área aberta como atual', () => {
    renderShell('/vagas')
    expect(screen.getByRole('link', { name: 'Vagas' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Hoje' })).not.toHaveAttribute('aria-current')
  })

  it('troca de tela ao clicar no menu', async () => {
    renderShell()
    expect(screen.getByText('tela hoje')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Candidaturas' }))
    expect(screen.getByText('tela candidaturas')).toBeInTheDocument()
  })

  it('oferece o atalho para pular direto ao conteúdo', () => {
    renderShell()
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute(
      'href',
      '#conteudo',
    )
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo')
  })

  it('mostra quem está logado e sai ao clicar no avatar', async () => {
    renderShell()
    const avatar = screen.getByRole('button', { name: 'Davi: sair' })
    expect(avatar).toHaveTextContent('D')
    await userEvent.click(avatar)
    expect(signOut).toHaveBeenCalledOnce()
  })
})
