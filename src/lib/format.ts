// Formatação do que vem do back para o que o usuário lê.

import { WORK_MODES, type WorkMode } from '../api/catalog'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * O back manda data e hora sem fuso ("2026-12-14T09:30:00.123456"). Lê como hora local, sem
 * depender de como cada navegador interpreta esse formato.
 */
export function parseLocal(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value)
  if (!match) {
    return new Date(Number.NaN)
  }
  const [, y, m, d, h = '0', min = '0', s = '0'] = match
  return new Date(Number(y), Number(m) - 1, Number(d), Number(h), Number(min), Number(s))
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Quantos dias de calendário se passaram (0 = hoje). */
export function daysAgo(value: string, now = new Date()): number {
  const date = parseLocal(value)
  if (Number.isNaN(date.getTime())) {
    return Number.POSITIVE_INFINITY
  }
  return Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS)
}

/** "hoje", "ontem", "há 3 dias" ou a data ("12 nov."). */
export function formatDay(value: string | null, now = new Date()): string {
  if (!value) {
    return 'sem data'
  }
  const days = daysAgo(value, now)
  if (!Number.isFinite(days)) {
    return 'sem data'
  }
  if (days <= 0) return 'hoje'
  if (days === 1) return 'ontem'
  if (days < 7) return `há ${days} dias`
  const date = parseLocal(value)
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

/** Data e hora curtas ("14/12, 09:30"). */
export function formatDateTime(value: string | null): string {
  if (!value) {
    return '—'
  }
  const date = parseLocal(value)
  return `${date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}, ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** Vaga publicada hoje ou nos dois dias anteriores. */
export function isRecent(value: string | null, now = new Date()): boolean {
  return value !== null && daysAgo(value, now) <= 2
}

/** "São Paulo, SP", "Remoto" ou "Remoto · Lisboa". */
export function formatPlace(
  city: string | null,
  state: string | null,
  workMode: WorkMode | null,
): string | null {
  const place = [city, state].filter((part) => part && part.trim() !== '').join(', ')
  const mode = workMode ? WORK_MODES[workMode] : null
  if (mode && place) return `${mode} · ${place}`
  return mode ?? (place || null)
}

const numberFormat = new Intl.NumberFormat('pt-BR')

/** Faixa de salário sem moeda (o back não guarda a moeda nem o período). */
export function formatSalary(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null && min !== max) {
    return `${numberFormat.format(min)} a ${numberFormat.format(max)}`
  }
  const value = min ?? max
  return value === null ? null : numberFormat.format(value)
}

const BLOCK_TAGS = new Set(['P', 'DIV', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TR'])

/**
 * Descrição da vaga como texto. Algumas fontes mandam HTML: ele é lido num documento à parte
 * (que não executa nada) e vira texto com as quebras de linha. Nunca vai para a página como HTML.
 */
export function htmlToText(value: string | null): string {
  if (!value) {
    return ''
  }
  if (!/<[a-z!/][\s\S]*>/i.test(value)) {
    return value.trim()
  }
  const doc = new DOMParser().parseFromString(value, 'text/html')
  const parts: string[] = []
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent ?? '')
      return
    }
    if (!(node instanceof Element)) {
      return
    }
    if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') {
      return
    }
    if (node.tagName === 'BR') {
      parts.push('\n')
      return
    }
    if (node.tagName === 'LI') {
      // Item de lista: uma linha só, sem linha em branco entre os itens.
      parts.push('\n• ')
      node.childNodes.forEach(walk)
      return
    }
    const block = BLOCK_TAGS.has(node.tagName)
    if (block) parts.push('\n')
    node.childNodes.forEach(walk)
    if (block) parts.push('\n')
  }
  doc.body.childNodes.forEach(walk)
  return parts
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Primeiro nome, para a saudação. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}
