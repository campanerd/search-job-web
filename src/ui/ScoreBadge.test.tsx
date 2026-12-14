import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ScoreBadge } from './ScoreBadge'

describe('ScoreBadge', () => {
  it.each([
    [100, 'great', 'ótimo'],
    [75, 'great', 'ótimo'],
    [74, 'good', 'bom'],
    [50, 'good', 'bom'],
    [49, 'low', 'fraco'],
    [0, 'low', 'fraco'],
  ] as const)('nota %i fica na faixa %s', (score, tier, label) => {
    const { container } = render(<ScoreBadge score={score} />)
    expect(container.querySelector('.badge')).toHaveClass(tier)
    expect(screen.getByText(`Encaixe ${score} de 100, ${label}`)).toBeInTheDocument()
  })

  it('arredonda e limita a nota entre 0 e 100', () => {
    const { container, rerender } = render(<ScoreBadge score={63.6} />)
    const badge = () => container.querySelector('.badge')
    expect(badge()).toHaveTextContent('64')
    rerender(<ScoreBadge score={140} />)
    expect(badge()).toHaveTextContent('100')
    rerender(<ScoreBadge score={-5} />)
    expect(badge()).toHaveTextContent('0')
  })

  it('mostra a palavra da faixa quando pedido', () => {
    const { container } = render(<ScoreBadge score={41} showLabel />)
    expect(container.querySelector('.label')).toHaveTextContent('fraco')
  })

  it('sem nota mostra um traço', () => {
    const { container } = render(<ScoreBadge score={null} />)
    expect(container.querySelector('.badge')).toHaveTextContent('–')
    expect(screen.getByText('Sem nota')).toBeInTheDocument()
  })
})
