import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

function renderShell(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<p>tela hoje</p>} />
          <Route path="vagas" element={<p>tela vagas</p>} />
          <Route path="candidaturas" element={<p>tela candidaturas</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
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
})
