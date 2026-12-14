import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TechTag } from './TechTag'

describe('TechTag', () => {
  it.each([
    ['have', 'você tem'],
    ['missing', 'falta'],
    ['unknown', 'não informado'],
  ] as const)('situação %s é dita em texto, não só pela cor', (status, text) => {
    render(<TechTag name="Java" status={status} />)
    const tag = screen.getByTitle(`Java: ${text}`)
    expect(tag).toHaveClass('tag', status)
    expect(tag).toHaveTextContent(`Java, ${text}`)
  })
})
