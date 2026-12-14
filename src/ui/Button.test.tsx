import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('é secundário e do tipo button por padrão', () => {
    render(<Button>Salvar</Button>)
    const button = screen.getByRole('button', { name: 'Salvar' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('button', 'secondary', 'md')
  })

  it('aplica a variante e o tamanho pedidos', () => {
    render(
      <Button variant="ai" size="sm">
        Responder com IA
      </Button>,
    )
    expect(screen.getByRole('button')).toHaveClass('ai', 'sm')
  })

  it('chama onClick ao clicar', async () => {
    const onClick = vi.fn<() => void>()
    render(<Button onClick={onClick}>Candidatar</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Candidatar' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('enquanto carrega, fica ocupado e não aceita clique', async () => {
    const onClick = vi.fn<() => void>()
    render(
      <Button loading onClick={onClick}>
        Salvando
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Salvando' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('mostra o ícone antes do texto', () => {
    render(<Button icon={<svg data-testid="icon" />}>Filtros</Button>)
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })
})
