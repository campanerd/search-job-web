import { request } from './http'
import type { ProfileSuggestion } from './profiles'

/** Limites do back para o currículo: 5 MB no PDF, 30 mil caracteres no texto. */
export const RESUME_FILE_MAX = 5 * 1024 * 1024
export const RESUME_TEXT_MAX = 30_000

/** Sugestão da IA a partir do currículo (nada é salvo sozinho). */
export interface ResumeSuggestion extends ProfileSuggestion {
  /** Resumo da pessoa, que pode virar o texto "sobre" se ela quiser. */
  summary: string | null
}

/** Manda o PDF (multipart, campo `file`) ou o texto (JSON). */
export function suggestFromResume(resume: File | string): Promise<ResumeSuggestion> {
  let body: unknown = { text: resume }
  if (resume instanceof File) {
    const form = new FormData()
    form.append('file', resume)
    body = form
  }
  return request<ResumeSuggestion>('POST', '/users/me/resume/suggest', { body })
}
