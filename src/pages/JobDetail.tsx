import {
  IconAlertTriangle,
  IconCopy,
  IconExternalLink,
  IconSparkles,
  IconTrash,
} from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  applicationsKey,
  deleteApplication,
  listApplications,
  saveApplication,
} from '../api/applications'
import {
  APPLICATION_STATUSES,
  AREAS,
  CONTRACT_TYPES,
  LEVELS,
  PROFILE_FIELDS,
  SKILL_LEVELS,
  SOURCES,
  options,
  type ApplicationStatus,
} from '../api/catalog'
import { ApiError } from '../api/http'
import {
  analysisKey,
  analyzeJob,
  answersKey,
  createAnswer,
  deleteAnswer,
  getAnalysis,
  getJob,
  jobKey,
  listAnswers,
  type RequirementStatus,
} from '../api/jobs'
import { getSkills, skillsKey } from '../api/me'
import type { ProfileJobMatch } from '../api/profiles'
import { formatDay, formatPlace, formatSalary, htmlToText, isRecent } from '../lib/format'
import { useCurrentUser } from '../state/userContext'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { ErrorBox, SkeletonList } from '../ui/Feedback'
import { ScoreBadge } from '../ui/ScoreBadge'
import { TechTag, type TechStatus } from '../ui/TechTag'
import styles from './JobDetail.module.css'

const TECH_STATUS: Record<RequirementStatus, TechStatus> = {
  HAVE: 'have',
  MISSING: 'missing',
  UNKNOWN: 'unknown',
}

export interface JobDetailProps {
  jobId: number
  /** Resultado da busca do perfil, quando a vaga veio de um perfil. */
  match?: ProfileJobMatch
  /** Encaixe de 0 a 100, já calculado para o perfil. */
  percent?: number | null
}

/** Tudo sobre uma vaga, ao lado da lista. */
export function JobDetail({ jobId, match, percent }: JobDetailProps) {
  const user = useCurrentUser()
  const job = useQuery({ queryKey: jobKey(jobId), queryFn: ({ signal }) => getJob(jobId, signal) })
  const skills = useQuery({
    queryKey: skillsKey(user.id),
    queryFn: ({ signal }) => getSkills(user.id, signal),
  })

  if (job.isPending) return <SkeletonList rows={4} label="Carregando a vaga" />
  if (job.isError) return <ErrorBox error={job.error} onRetry={() => job.refetch()} />

  const data = job.data
  const known = new Set((skills.data ?? []).map((skill) => skill.name.toLocaleLowerCase('pt-BR')))
  const place = formatPlace(data.city, data.state, data.workMode)
  const salary = formatSalary(data.salaryMin, data.salaryMax)
  const description = htmlToText(data.description)

  return (
    <article className={styles.detail} aria-labelledby={`vaga-${data.id}`}>
      {!data.active && (
        <p className={styles.closed}>
          <IconAlertTriangle size={18} aria-hidden="true" /> Esta vaga foi encerrada na fonte.
        </p>
      )}
      <header className={styles.header}>
        {percent !== undefined && <ScoreBadge score={percent} size="lg" showLabel />}
        <div className={styles.heading}>
          <h2 id={`vaga-${data.id}`} className={styles.title}>
            {data.title}
          </h2>
          <p className={styles.company}>
            {data.company ?? 'Empresa não informada'}
            {data.platform && <span className={styles.muted}> · via {data.platform}</span>}
          </p>
        </div>
      </header>

      <ul className={styles.facts} aria-label="Sobre a vaga">
        {isRecent(data.publishedAt) && (
          <li>
            <Chip tone="new">Nova</Chip>
          </li>
        )}
        <li>
          <Chip>{formatDay(data.publishedAt)}</Chip>
        </li>
        {data.level && (
          <li>
            <Chip>{LEVELS[data.level]}</Chip>
          </li>
        )}
        {data.area && (
          <li>
            <Chip>{AREAS[data.area]}</Chip>
          </li>
        )}
        {place && (
          <li>
            <Chip>{place}</Chip>
          </li>
        )}
        {data.contractType && (
          <li>
            <Chip>{CONTRACT_TYPES[data.contractType]}</Chip>
          </li>
        )}
        {salary && (
          <li>
            <Chip tone="good">{salary}</Chip>
          </li>
        )}
        <li>
          <Chip tone="muted">{SOURCES[data.source]}</Chip>
        </li>
      </ul>

      <div className={styles.actions}>
        {data.url && (
          <a className={styles.apply} href={data.url} target="_blank" rel="noopener noreferrer">
            Candidatar-se <IconExternalLink size={16} aria-hidden="true" />
            <span className="visually-hidden">(abre em outra aba)</span>
          </a>
        )}
        {data.siteLink && (
          <a className={styles.link} href={data.siteLink} target="_blank" rel="noopener noreferrer">
            Ver no site da fonte <IconExternalLink size={14} aria-hidden="true" />
            <span className="visually-hidden">(abre em outra aba)</span>
          </a>
        )}
        <ApplicationControl jobId={data.id} />
      </div>

      {match && (match.unknownFields.length > 0 || match.duplicates > 0) && (
        <ul className={styles.notes}>
          {match.unknownFields.length > 0 && (
            <li>
              A vaga não informa:{' '}
              {match.unknownFields.map((field) => PROFILE_FIELDS[field] ?? field).join(', ')}. Ela
              aparece porque não dá para descartar.
            </li>
          )}
          {match.duplicates > 0 && (
            <li>
              Também aparece em {match.duplicates}{' '}
              {match.duplicates === 1 ? 'outro lugar' : 'outros lugares'} (mesmo título e empresa).
            </li>
          )}
        </ul>
      )}

      <section className={styles.section} aria-labelledby={`tecs-${data.id}`}>
        <h3 id={`tecs-${data.id}`} className={styles.sectionTitle}>
          Tecnologias
        </h3>
        {data.technologies.length === 0 ? (
          <p className={styles.muted}>A fonte não informou as tecnologias desta vaga.</p>
        ) : (
          <>
            <ul className={styles.tags}>
              {data.technologies.map((name) => (
                <li key={name}>
                  <TechTag
                    name={name}
                    status={known.has(name.toLocaleLowerCase('pt-BR')) ? 'have' : 'missing'}
                  />
                </li>
              ))}
            </ul>
            {skills.isSuccess && skills.data.length === 0 && (
              <p className={styles.hint}>
                Cadastre as suas habilidades em <strong>Eu</strong> para ver o que você já tem.
              </p>
            )}
          </>
        )}
      </section>

      <AnalysisSection jobId={data.id} />
      <AnswersSection jobId={data.id} />

      <section className={styles.section} aria-labelledby={`desc-${data.id}`}>
        <h3 id={`desc-${data.id}`} className={styles.sectionTitle}>
          Descrição
        </h3>
        {description === '' ? (
          <p className={styles.muted}>
            A descrição ainda não chegou. Ela vem no detalhe da vaga, numa próxima busca.
          </p>
        ) : (
          <Description text={description} />
        )}
      </section>
    </article>
  )
}

/** Texto longo começa recolhido. */
function Description({ text }: { text: string }) {
  const long = text.length > 900
  const [open, setOpen] = useState(!long)
  return (
    <div>
      <p className={`${styles.description} ${open ? '' : styles.clamped}`}>{text}</p>
      {long && (
        <button type="button" className={styles.more} onClick={() => setOpen(!open)}>
          {open ? 'Mostrar menos' : 'Ler a descrição inteira'}
        </button>
      )}
    </div>
  )
}

/** Situação da vaga para a pessoa: não salva, salva, candidatei... */
function ApplicationControl({ jobId }: { jobId: number }) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const applications = useQuery({
    queryKey: applicationsKey(user.id),
    queryFn: ({ signal }) => listApplications(user.id, signal),
  })
  const current = applications.data?.find((application) => application.jobId === jobId)

  const mutation = useMutation({
    mutationFn: async (status: ApplicationStatus | null) => {
      if (status === null) {
        await deleteApplication(user.id, jobId)
      } else {
        await saveApplication(user.id, jobId, status, current?.notes ?? null)
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: applicationsKey(user.id) }),
  })

  return (
    <label className={styles.status}>
      <span className={styles.statusLabel}>Situação</span>
      <select
        className={styles.statusSelect}
        value={current?.status ?? ''}
        disabled={applications.isPending || mutation.isPending}
        data-status={current?.status ?? 'NONE'}
        onChange={(event) =>
          mutation.mutate(
            event.target.value === '' ? null : (event.target.value as ApplicationStatus),
          )
        }
      >
        <option value="">Não salva</option>
        {options(APPLICATION_STATUSES).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {mutation.isError && <span className={styles.inlineError}>Não deu para salvar.</span>}
    </label>
  )
}

/** O que a vaga pede, lido pela IA e comparado com as habilidades da pessoa. */
function AnalysisSection({ jobId }: { jobId: number }) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const key = analysisKey(jobId, user.id)
  const analysis = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      try {
        return await getAnalysis(jobId, user.id, signal)
      } catch (error) {
        // 404 = ainda não foi pedida: não é erro para mostrar.
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }
    },
  })
  const analyze = useMutation({
    mutationFn: (refresh: boolean) => analyzeJob(jobId, user.id, refresh),
    onSuccess: (result) => queryClient.setQueryData(key, result),
  })

  const data = analysis.data
  return (
    <section className={`${styles.section} ${styles.aiBox}`} aria-labelledby={`ia-${jobId}`}>
      <div className={styles.sectionHead}>
        <h3 id={`ia-${jobId}`} className={styles.sectionTitle}>
          <IconSparkles size={18} aria-hidden="true" /> O que a vaga pede
        </h3>
        <Button
          variant="ai"
          size="sm"
          loading={analyze.isPending}
          disabled={analysis.isPending}
          onClick={() => analyze.mutate(Boolean(data))}
        >
          {data ? 'Analisar de novo' : 'Analisar com IA'}
        </Button>
      </div>
      {analysis.isError && <ErrorBox error={analysis.error} />}
      {analyze.isError && <ErrorBox error={analyze.error} />}
      {!data && !analysis.isPending && !analyze.isError && (
        <p className={styles.muted}>
          A IA lê a descrição, lista os requisitos e compara com as suas habilidades.
        </p>
      )}
      {data && (
        <>
          <p className={styles.counts}>
            <span>
              <strong>{data.counts.have}</strong> você tem
            </span>
            <span>
              <strong>{data.counts.missing}</strong> faltam
            </span>
            <span>
              <strong>{data.counts.unknown}</strong> sem como saber
            </span>
          </p>
          <ul className={styles.requirements}>
            {data.requirements.map((requirement) => (
              <li key={`${requirement.kind}-${requirement.name}`}>
                <TechTag name={requirement.name} status={TECH_STATUS[requirement.status]} />
                {requirement.required && <span className={styles.required}>obrigatório</span>}
                {requirement.level && (
                  <span className={styles.muted}>seu nível: {SKILL_LEVELS[requirement.level]}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** Rascunhos de resposta para as perguntas da candidatura. */
function AnswersSection({ jobId }: { jobId: number }) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const key = answersKey(user.id, jobId)
  const [question, setQuestion] = useState('')
  const [copied, setCopied] = useState<number | null>(null)
  const answers = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => listAnswers(user.id, jobId, signal),
  })
  const create = useMutation({
    mutationFn: (text: string) => createAnswer(user.id, jobId, text),
    onSuccess: async () => {
      setQuestion('')
      await queryClient.invalidateQueries({ queryKey: key })
    },
  })
  const remove = useMutation({
    mutationFn: (answerId: number) => deleteAnswer(user.id, jobId, answerId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = question.trim()
    if (text !== '') create.mutate(text)
  }

  const copy = async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(id)
    } catch {
      setCopied(null)
    }
  }

  return (
    <section className={styles.section} aria-labelledby={`resp-${jobId}`}>
      <h3 id={`resp-${jobId}`} className={styles.sectionTitle}>
        Perguntas da candidatura
      </h3>
      <form className={styles.ask} onSubmit={submit}>
        <label htmlFor={`pergunta-${jobId}`} className="visually-hidden">
          Pergunta do formulário da vaga
        </label>
        <textarea
          id={`pergunta-${jobId}`}
          className={styles.askInput}
          value={question}
          maxLength={2000}
          rows={2}
          placeholder="Cole aqui uma pergunta do formulário (ex.: Por que você quer trabalhar aqui?)"
          onChange={(event) => setQuestion(event.target.value)}
        />
        <Button
          type="submit"
          variant="ai"
          size="sm"
          icon={<IconSparkles size={16} />}
          loading={create.isPending}
          disabled={question.trim() === ''}
        >
          Escrever rascunho
        </Button>
      </form>
      {create.isError && <ErrorBox error={create.error} />}
      {answers.isError && <ErrorBox error={answers.error} onRetry={() => answers.refetch()} />}
      {answers.data && answers.data.length > 0 && (
        <ul className={styles.answers}>
          {answers.data.map((answer) => (
            <li key={answer.id} className={styles.answer}>
              <p className={styles.question}>{answer.question}</p>
              <p className={styles.answerText}>{answer.answer}</p>
              {answer.undeclaredClaims.length > 0 && (
                <div className={styles.claims}>
                  <IconAlertTriangle size={16} aria-hidden="true" />
                  <div>
                    <p>Confira antes de usar: o rascunho afirma coisas que você não declarou.</p>
                    <ul>
                      {answer.undeclaredClaims.map((claim) => (
                        <li key={claim}>{claim}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <div className={styles.answerActions}>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<IconCopy size={16} />}
                  onClick={() => void copy(answer.id, answer.answer)}
                >
                  {copied === answer.id ? 'Copiado' : 'Copiar'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<IconTrash size={16} />}
                  loading={remove.isPending && remove.variables === answer.id}
                  onClick={() => remove.mutate(answer.id)}
                >
                  Apagar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
