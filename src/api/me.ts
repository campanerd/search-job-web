import type { SkillLevel } from './catalog'
import { request } from './http'
import type { User } from './users'

/** Habilidade da pessoa: tecnologia e o quanto ela sabe. */
export interface Skill {
  technologyId: number
  name: string
  level: SkillLevel
}

export interface Technology {
  id: number
  name: string
}

export const skillsKey = (userId: number) => ['skills', userId] as const
export const technologiesKey = (name: string) => ['technologies', name] as const

export const updateUser = (id: number, name: string, about: string | null) =>
  request<User>('PUT', `/users/${id}`, { body: { name, about } })

export const getSkills = (userId: number, signal?: AbortSignal) =>
  request<Skill[]>('GET', `/users/${userId}/skills`, { signal })

export const replaceSkills = (userId: number, items: { name: string; level: SkillLevel }[]) =>
  request<Skill[]>('PUT', `/users/${userId}/skills`, { body: items })

/** Tecnologias conhecidas cujo nome contém o texto (para sugerir enquanto se digita). */
export const searchTechnologies = (name: string, signal?: AbortSignal) =>
  request<Technology[]>('GET', '/technologies', { query: { name, limit: 20 }, signal })
