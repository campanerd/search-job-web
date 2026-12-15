import type { ApplicationStatus } from './catalog'
import { request, send } from './http'

/** O que a pessoa fez com uma vaga: salvou, se candidatou, entrevista... */
export interface Application {
  jobId: number
  jobTitle: string | null
  company: string | null
  status: ApplicationStatus
  /** Preenchido na primeira vez que o status vira "Candidatei". */
  appliedAt: string | null
  notes: string | null
  updatedAt: string
}

export const applicationsKey = (userId: number) => ['applications', userId] as const

export const listApplications = (userId: number, signal?: AbortSignal) =>
  request<Application[]>('GET', `/users/${userId}/applications`, { signal })

/** Cria ou atualiza (o back guarda uma por pessoa e vaga). */
export const saveApplication = (
  userId: number,
  jobId: number,
  status: ApplicationStatus,
  notes: string | null,
) =>
  request<Application>('PUT', `/users/${userId}/applications/${jobId}`, {
    body: { status, notes },
  })

export const deleteApplication = (userId: number, jobId: number) =>
  send('DELETE', `/users/${userId}/applications/${jobId}`)
