import {
  AREAS,
  CONTRACT_TYPES,
  LEVELS,
  WORK_MODES,
  type Area,
  type ContractType,
  type JobSort,
  type Level,
  type Requirement,
  type WorkMode,
} from './catalog'
import { request, send } from './http'
import type { Job, Page } from './jobs'

/** Perfil de busca: o que a pessoa procura. Os filtros são todos opcionais. */
export interface Profile {
  id: number
  userId: number
  name: string
  level: Level | null
  area: Area | null
  workMode: WorkMode | null
  contractType: ContractType | null
  city: string | null
  state: string | null
  minSalary: number | null
  /** O que a pessoa busca, em texto livre (a IA usa para sugerir filtros). */
  intent: string | null
  createdAt: string
  updatedAt: string
}

/** O dono do perfil é quem está logado: o back não recebe o `userId`. */
export type ProfileInput = Omit<Profile, 'id' | 'userId' | 'createdAt' | 'updatedAt'>

export interface ProfileTechnology {
  technologyId: number
  name: string
  requirement: Requirement
  /** Peso de 1 a 10; só conta na nota quando a tecnologia é desejável. */
  weight: number
}

export interface ProfileTechnologyInput {
  name: string
  requirement: Requirement
  weight: number | null
}

/** Uma vaga que passou nos filtros do perfil, com a nota e o que bateu. */
export interface ProfileJobMatch {
  job: Job
  siteLink: string | null
  /** Soma dos pesos das tecnologias desejáveis que a vaga tem (não vai de 0 a 100). */
  score: number
  /** A vaga trouxe a lista de tecnologias; sem ela, não dá para dar nota. */
  technologiesKnown: boolean
  matchedPreferred: string[]
  matchedRequired: string[]
  /** Filtros do perfil que a vaga não informa (nível, cidade...). */
  unknownFields: string[]
  /** A mesma vaga em outras fontes ou repositórios. */
  duplicates: number
  duplicateJobIds: number[]
}

/** Sugestão da IA a partir do texto livre do perfil (nada é salvo sozinho). */
export interface ProfileSuggestion {
  level: Level | null
  area: Area | null
  workMode: WorkMode | null
  contractType: ContractType | null
  technologies: { name: string; requirement: Requirement; technologyId: number | null }[]
}

export const profilesKey = (userId: number) => ['profiles', userId] as const
export const profileTechnologiesKey = (profileId: number) =>
  ['profile-technologies', profileId] as const
export const matchesKey = (profileId: number, sort: JobSort) =>
  ['matches', profileId, sort] as const

export const listProfiles = (signal?: AbortSignal) =>
  request<Profile[]>('GET', '/profiles', { signal })

export const createProfile = (input: ProfileInput) =>
  request<Profile>('POST', '/profiles', { body: input })

export const updateProfile = (id: number, input: ProfileInput) =>
  request<Profile>('PUT', `/profiles/${id}`, { body: input })

export const deleteProfile = (id: number) => send('DELETE', `/profiles/${id}`)

export const getProfileTechnologies = (profileId: number, signal?: AbortSignal) =>
  request<ProfileTechnology[]>('GET', `/profiles/${profileId}/technologies`, { signal })

export const replaceProfileTechnologies = (profileId: number, items: ProfileTechnologyInput[]) =>
  request<ProfileTechnology[]>('PUT', `/profiles/${profileId}/technologies`, { body: items })

export const searchProfileJobs = (
  profileId: number,
  sort: JobSort,
  page: number,
  size: number,
  signal?: AbortSignal,
) =>
  request<Page<ProfileJobMatch>>('GET', `/profiles/${profileId}/jobs`, {
    query: { sort, page, size },
    signal,
  })

export const suggestProfile = (profileId: number) =>
  request<ProfileSuggestion>('POST', `/profiles/${profileId}/ai/suggest`)

/** Maior nota possível no perfil: a soma dos pesos das tecnologias desejáveis. */
export function maxScore(technologies: ProfileTechnology[]): number {
  return technologies
    .filter((technology) => technology.requirement === 'PREFERRED')
    .reduce((sum, technology) => sum + technology.weight, 0)
}

/**
 * Encaixe de 0 a 100 para o selo: a nota da vaga em relação à maior possível no perfil.
 * Sem tecnologias na vaga, ou sem desejáveis no perfil, não há base para a nota (`null`).
 */
export function fitPercent(match: ProfileJobMatch, max: number): number | null {
  if (!match.technologiesKnown || max <= 0) {
    return null
  }
  return Math.round((Math.min(match.score, max) / max) * 100)
}

/** Resumo do perfil em palavras: nível, área, modalidade, contrato. */
export function profileSummary(profile: Profile): string[] {
  const parts: (string | null)[] = [
    profile.level && LEVELS[profile.level],
    profile.area && AREAS[profile.area],
    profile.workMode && WORK_MODES[profile.workMode],
    profile.contractType && CONTRACT_TYPES[profile.contractType],
  ]
  return parts.filter((part): part is string => part !== null)
}
