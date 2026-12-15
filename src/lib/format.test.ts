import { describe, expect, it } from 'vitest'
import {
  daysAgo,
  firstName,
  formatDay,
  formatPlace,
  formatSalary,
  htmlToText,
  isRecent,
  parseLocal,
} from './format'

const now = new Date(2026, 11, 14, 15, 0, 0)

describe('parseLocal', () => {
  it('lê a data sem fuso como hora local, com ou sem fração de segundo', () => {
    expect(parseLocal('2026-12-14T09:30:00.123456')).toEqual(new Date(2026, 11, 14, 9, 30, 0))
    expect(parseLocal('2026-12-14')).toEqual(new Date(2026, 11, 14))
    expect(Number.isNaN(parseLocal('ontem').getTime())).toBe(true)
  })
})

describe('formatDay e isRecent', () => {
  it('conta dias de calendário, não horas', () => {
    expect(daysAgo('2026-12-13T23:59:00', now)).toBe(1)
    expect(formatDay('2026-12-14T00:10:00', now)).toBe('hoje')
    expect(formatDay('2026-12-13T08:00:00', now)).toBe('ontem')
    expect(formatDay('2026-12-10T08:00:00', now)).toBe('há 4 dias')
    expect(formatDay(null, now)).toBe('sem data')
  })

  it('mostra a data quando passou uma semana', () => {
    expect(formatDay('2026-11-20T08:00:00', now)).toMatch(/20/)
  })

  it('nova = publicada nos últimos dois dias', () => {
    expect(isRecent('2026-12-12T08:00:00', now)).toBe(true)
    expect(isRecent('2026-12-11T08:00:00', now)).toBe(false)
    expect(isRecent(null, now)).toBe(false)
  })
})

describe('formatPlace e formatSalary', () => {
  it('junta modalidade e lugar', () => {
    expect(formatPlace('São Paulo', 'SP', 'HYBRID')).toBe('Híbrido · São Paulo, SP')
    expect(formatPlace(null, null, 'REMOTE')).toBe('Remoto')
    expect(formatPlace('Lisboa', null, null)).toBe('Lisboa')
    expect(formatPlace(null, ' ', null)).toBeNull()
  })

  it('mostra a faixa de salário ou um valor só', () => {
    expect(formatSalary(4000, 6000)).toBe('4.000 a 6.000')
    expect(formatSalary(null, 5000)).toBe('5.000')
    expect(formatSalary(5000, 5000)).toBe('5.000')
    expect(formatSalary(null, null)).toBeNull()
  })
})

describe('htmlToText', () => {
  it('deixa o texto puro como está', () => {
    expect(htmlToText('  Vaga para Java  ')).toBe('Vaga para Java')
    expect(htmlToText(null)).toBe('')
  })

  it('tira as tags, mantém as quebras e marca os itens de lista', () => {
    const text = htmlToText('<p>Requisitos:</p><ul><li>Java</li><li>SQL</li></ul>Fim<br>linha')
    expect(text).toBe('Requisitos:\n\n• Java\n• SQL\nFim\nlinha')
  })

  it('descarta scripts e estilos', () => {
    expect(htmlToText('<p>Oi</p><script>alert(1)</script><style>p{}</style>')).toBe('Oi')
  })
})

describe('firstName', () => {
  it('pega o primeiro nome', () => {
    expect(firstName('  Davi  Campaner ')).toBe('Davi')
  })
})
