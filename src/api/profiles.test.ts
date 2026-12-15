import { describe, expect, it } from 'vitest'
import { job, match } from '../test/fixtures'
import { fitPercent, maxScore, profileSummary, type ProfileTechnology } from './profiles'
import { backendProfile } from '../test/fixtures'

const technologies: ProfileTechnology[] = [
  { technologyId: 1, name: 'Java', requirement: 'REQUIRED', weight: 5 },
  { technologyId: 2, name: 'Spring', requirement: 'PREFERRED', weight: 6 },
  { technologyId: 3, name: 'Docker', requirement: 'PREFERRED', weight: 2 },
  { technologyId: 4, name: 'PHP', requirement: 'AVOID', weight: 5 },
]

describe('nota de encaixe', () => {
  it('a maior nota é a soma dos pesos das desejáveis', () => {
    expect(maxScore(technologies)).toBe(8)
    expect(maxScore([])).toBe(0)
  })

  it('vira porcentagem da maior nota possível', () => {
    expect(fitPercent(match(job(1), 6), 8)).toBe(75)
    expect(fitPercent(match(job(1), 8), 8)).toBe(100)
    expect(fitPercent(match(job(1), 0), 8)).toBe(0)
  })

  it('fica sem nota quando a vaga não traz tecnologias ou o perfil não tem desejáveis', () => {
    expect(fitPercent(match(job(1), 0, { technologiesKnown: false }), 8)).toBeNull()
    expect(fitPercent(match(job(1), 0), 0)).toBeNull()
  })
})

describe('profileSummary', () => {
  it('resume os filtros preenchidos em português', () => {
    expect(profileSummary(backendProfile)).toEqual(['Júnior', 'Back-end', 'Remoto'])
  })
})
