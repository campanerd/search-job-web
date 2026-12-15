// Dados de exemplo inventados (nenhum vem de uma fonte de vagas real).
import type { Job } from '../api/jobs'
import type { Profile, ProfileJobMatch } from '../api/profiles'

export const backendProfile: Profile = {
  id: 10,
  userId: 2,
  name: 'Back-end Java',
  level: 'JUNIOR',
  area: 'BACKEND',
  workMode: 'REMOTE',
  contractType: null,
  city: null,
  state: null,
  minSalary: null,
  intent: 'Primeira vaga de back-end com Java.',
  createdAt: '2026-12-01T10:00:00',
  updatedAt: '2026-12-01T10:00:00',
}

export function job(id: number, overrides: Partial<Job> = {}): Job {
  return {
    id,
    source: 'HIMALAYAS',
    externalId: `ext-${id}`,
    slug: null,
    title: `Vaga ${id}`,
    company: 'Empresa Exemplo',
    platform: null,
    url: 'https://exemplo.test/candidatura',
    description: null,
    level: 'JUNIOR',
    area: 'BACKEND',
    workMode: 'REMOTE',
    contractType: null,
    city: null,
    state: null,
    salaryMin: null,
    salaryMax: null,
    publishedAt: '2026-11-01T09:00:00',
    active: true,
    syncedAt: '2026-11-01T09:00:00',
    ...overrides,
  }
}

export function match(
  jobData: Job,
  score: number,
  overrides: Partial<ProfileJobMatch> = {},
): ProfileJobMatch {
  return {
    job: jobData,
    siteLink: null,
    score,
    technologiesKnown: true,
    matchedPreferred: [],
    matchedRequired: [],
    unknownFields: [],
    duplicates: 0,
    duplicateJobIds: [],
    ...overrides,
  }
}
