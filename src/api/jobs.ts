import type {
  Area,
  ContractType,
  Level,
  RequirementKind,
  SkillLevel,
  Source,
  WorkMode,
} from './catalog'
import { request, send } from './http'

/** Página de resultados do back. */
export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

/** Vaga guardada no banco. O que a fonte não traz fica `null`. */
export interface Job {
  id: number
  source: Source
  externalId: string
  slug: string | null
  title: string
  company: string | null
  platform: string | null
  /** Link de candidatura (externo). */
  url: string | null
  description: string | null
  level: Level | null
  area: Area | null
  workMode: WorkMode | null
  contractType: ContractType | null
  city: string | null
  state: string | null
  salaryMin: number | null
  salaryMax: number | null
  publishedAt: string | null
  active: boolean
  syncedAt: string | null
}

export interface JobDetail extends Job {
  technologies: string[]
  /** Link da vaga no site da fonte, quando conhecido. */
  siteLink: string | null
}

export interface JobFilter {
  title?: string
  level?: Level
  area?: Area
  workMode?: WorkMode
  contractType?: ContractType
}

export type RequirementStatus = 'HAVE' | 'MISSING' | 'UNKNOWN'

/** Análise da IA: o que a vaga pede, comparado com as habilidades da pessoa. */
export interface JobAnalysis {
  jobId: number
  model: string
  analyzedAt: string
  cached: boolean
  counts: { have: number; missing: number; unknown: number }
  requirements: {
    name: string
    kind: RequirementKind
    required: boolean
    status: RequirementStatus
    level: SkillLevel | null
  }[]
}

/** Rascunho de resposta para uma pergunta da candidatura, escrito pela IA. */
export interface Answer {
  id: number
  userId: number
  jobId: number
  question: string
  answer: string
  /** Trechos que afirmam algo que a pessoa não declarou: conferir antes de usar. */
  undeclaredClaims: string[]
  createdAt: string
}

export const jobsKey = (filter: JobFilter) => ['jobs', filter] as const
export const jobKey = (id: number) => ['job', id] as const
export const analysisKey = (jobId: number, userId: number) => ['analysis', jobId, userId] as const
export const answersKey = (userId: number, jobId: number) => ['answers', userId, jobId] as const

export const listJobs = (filter: JobFilter, page: number, size: number, signal?: AbortSignal) =>
  request<Page<Job>>('GET', '/jobs', { query: { ...filter, page, size }, signal })

export const getJob = (id: number, signal?: AbortSignal) =>
  request<JobDetail>('GET', `/jobs/${id}`, { signal })

/** Análise já feita; 404 quando ainda não foi pedida. */
export const getAnalysis = (jobId: number, userId: number, signal?: AbortSignal) =>
  request<JobAnalysis>('GET', `/jobs/${jobId}/analysis`, { query: { userId }, signal })

export const analyzeJob = (jobId: number, userId: number, refresh = false) =>
  request<JobAnalysis>('POST', `/jobs/${jobId}/analysis`, { query: { userId, refresh } })

export const listAnswers = (userId: number, jobId: number, signal?: AbortSignal) =>
  request<Answer[]>('GET', `/users/${userId}/jobs/${jobId}/answers`, { signal })

export const createAnswer = (userId: number, jobId: number, question: string) =>
  request<Answer>('POST', `/users/${userId}/jobs/${jobId}/answers`, { body: { question } })

export const deleteAnswer = (userId: number, jobId: number, answerId: number) =>
  send('DELETE', `/users/${userId}/jobs/${jobId}/answers/${answerId}`)
