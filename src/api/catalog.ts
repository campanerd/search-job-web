// Listas fechadas do back (enums) e o texto em português que o usuário vê para cada valor.

import type { Role } from './users'

export const ROLES: Record<Role, string> = {
  USER: 'Usuário',
  DEV: 'Dev',
  ADMIN: 'Admin',
}

export const LEVELS = {
  INTERN: 'Estágio',
  JUNIOR: 'Júnior',
  MID: 'Pleno',
  SENIOR: 'Sênior',
  SPECIALIST: 'Especialista',
  TECH_LEAD: 'Tech lead',
  STAFF: 'Staff',
  COORDINATOR: 'Coordenação',
} as const
export type Level = keyof typeof LEVELS

export const AREAS = {
  BACKEND: 'Back-end',
  FRONTEND: 'Front-end',
  FULLSTACK: 'Full stack',
  MOBILE: 'Mobile',
  DATA: 'Dados',
  DEVOPS: 'DevOps',
  QA: 'QA',
  SECURITY: 'Segurança',
  AI: 'IA',
  PRODUCT: 'Produto',
  CX: 'CX',
} as const
export type Area = keyof typeof AREAS

export const WORK_MODES = {
  REMOTE: 'Remoto',
  HYBRID: 'Híbrido',
  ONSITE: 'Presencial',
} as const
export type WorkMode = keyof typeof WORK_MODES

export const CONTRACT_TYPES = {
  CLT: 'CLT',
  PJ: 'PJ',
} as const
export type ContractType = keyof typeof CONTRACT_TYPES

export const REQUIREMENTS = {
  REQUIRED: 'Obrigatória',
  PREFERRED: 'Desejável',
  AVOID: 'Evitar',
} as const
export type Requirement = keyof typeof REQUIREMENTS

export const APPLICATION_STATUSES = {
  SAVED: 'Salva',
  APPLIED: 'Candidatei',
  INTERVIEW: 'Entrevista',
  REJECTED: 'Recusada',
  DISCARDED: 'Descartada',
} as const
export type ApplicationStatus = keyof typeof APPLICATION_STATUSES

export const SKILL_LEVELS = {
  STUDYING: 'Estudando',
  BASIC: 'Básico',
  INTERMEDIATE: 'Intermediário',
  ADVANCED: 'Avançado',
} as const
export type SkillLevel = keyof typeof SKILL_LEVELS

export const SOURCES = {
  MEU_PADRINHO: 'Meu Padrinho',
  HIMALAYAS: 'Himalayas',
  API_BR: 'API BR',
  ITJOBS: 'ITJobs.pt',
  FREEHIRE: 'freehire',
} as const
export type Source = keyof typeof SOURCES

export const SYNC_STATUSES = {
  RUNNING: 'Buscando',
  SUCCEEDED: 'Concluída',
  FAILED: 'Falhou',
} as const
export type SyncStatus = keyof typeof SYNC_STATUSES

export const REQUIREMENT_KINDS = {
  TECHNOLOGY: 'Tecnologia',
  EXPERIENCE: 'Experiência',
  LANGUAGE: 'Idioma',
  OTHER: 'Outro',
} as const
export type RequirementKind = keyof typeof REQUIREMENT_KINDS

/** Ordem das vagas de um perfil. */
export const JOB_SORTS = {
  SCORE: 'Melhor encaixe',
  NEWEST: 'Mais recentes',
} as const
export type JobSort = keyof typeof JOB_SORTS

/** Filtros do perfil que a vaga não informa (vêm em `unknownFields` da busca). */
export const PROFILE_FIELDS: Record<string, string> = {
  level: 'nível',
  area: 'área',
  workMode: 'modalidade',
  contractType: 'contrato',
  city: 'cidade',
  state: 'estado',
  salary: 'salário',
}

/** Pares [valor, texto] de uma lista, na ordem em que foi escrita, para montar um `<select>`. */
export function options<K extends string>(labels: Record<K, string>): [K, string][] {
  return Object.entries(labels) as [K, string][]
}
