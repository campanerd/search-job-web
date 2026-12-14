import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

describe('AppRoutes', () => {
  it.each([
    ['/', 'Hoje'],
    ['/vagas', 'Vagas'],
    ['/candidaturas', 'Candidaturas'],
    ['/perfis', 'Perfis'],
    ['/eu', 'Eu'],
    ['/vitrine', 'Vitrine'],
  ])('%s abre a tela %s dentro da moldura', (path, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
  })

  it('endereço desconhecido mostra a página de não encontrado', () => {
    renderAt('/nao-existe')
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Voltar para Hoje' })).toBeInTheDocument()
  })
})
