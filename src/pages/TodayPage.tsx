import {
  IconAdjustments,
  IconArrowRight,
  IconBriefcase,
  IconCheck,
  IconRefresh,
  IconUser,
} from '@tabler/icons-react'
import { useQueries, useQuery } from '@tanstack/react-query'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'
import { applicationsKey, listApplications } from '../api/applications'
import { SOURCES, SYNC_STATUSES } from '../api/catalog'
import { getSkills, skillsKey } from '../api/me'
import {
  fitPercent,
  getProfileTechnologies,
  listProfiles,
  maxScore,
  profileTechnologiesKey,
  profilesKey,
  searchProfileJobs,
  type Profile,
  type ProfileJobMatch,
} from '../api/profiles'
import { listSyncRuns, syncRunsKey } from '../api/sync'
import { canSync } from '../api/users'
import { firstName, formatDateTime, formatDay, formatPlace, isRecent } from '../lib/format'
import { useCurrentUser } from '../state/userContext'
import { SyncButton } from '../sync/SyncButton'
import { ErrorBox, SkeletonList } from '../ui/Feedback'
import { ScoreBadge } from '../ui/ScoreBadge'
import page from './Page.module.css'
import styles from './TodayPage.module.css'

/** Quantas vagas de cada perfil a tela olha (as primeiras, que são as de maior encaixe). */
const PER_PROFILE = 30
const SHOWN = 8

function greeting(now = new Date()): string {
  const hour = now.getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

interface Pick {
  match: ProfileJobMatch
  profile: Profile
  percent: number | null
}

/** Hoje: o que há de novo e o que pede atenção, num relance. */
export function TodayPage() {
  const user = useCurrentUser()
  const profiles = useQuery({
    queryKey: profilesKey(user.id),
    queryFn: ({ signal }) => listProfiles(signal),
  })
  const applications = useQuery({
    queryKey: applicationsKey(user.id),
    queryFn: ({ signal }) => listApplications(signal),
  })
  const skills = useQuery({
    queryKey: skillsKey(user.id),
    queryFn: ({ signal }) => getSkills(signal),
  })
  const list = profiles.data ?? []
  const matches = useQueries({
    queries: list.map((profile) => ({
      queryKey: ['matches', profile.id, 'today'],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        searchProfileJobs(profile.id, 'SCORE', 0, PER_PROFILE, signal),
    })),
  })
  const technologies = useQueries({
    queries: list.map((profile) => ({
      queryKey: profileTechnologiesKey(profile.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => getProfileTechnologies(profile.id, signal),
    })),
  })

  // Junta as vagas de todos os perfis; a mesma vaga em dois perfis fica com o maior encaixe.
  const best = new Map<number, Pick>()
  list.forEach((profile, index) => {
    const max = maxScore(technologies[index]?.data ?? [])
    for (const match of matches[index]?.data?.items ?? []) {
      const percent = fitPercent(match, max)
      const previous = best.get(match.job.id)
      if (!previous || (percent ?? -1) > (previous.percent ?? -1)) {
        best.set(match.job.id, { match, profile, percent })
      }
    }
  })
  const all = [...best.values()].sort(
    (a, b) =>
      (b.percent ?? -1) - (a.percent ?? -1) ||
      (b.match.job.publishedAt ?? '').localeCompare(a.match.job.publishedAt ?? ''),
  )
  const recent = all.filter((pick) => isRecent(pick.match.job.publishedAt))
  const picks = (recent.length > 0 ? recent : all).slice(0, SHOWN)
  const matchesLoading = matches.some((query) => query.isPending)
  const matchesError = matches.find((query) => query.isError)?.error

  const apps = applications.data ?? []
  const saved = apps.filter((a) => a.status === 'SAVED')
  const applied = apps.filter((a) => a.status === 'APPLIED')
  const interviews = apps.filter((a) => a.status === 'INTERVIEW')

  const onboarding = profiles.isSuccess && (list.length === 0 || skills.data?.length === 0)

  return (
    <div className={page.page}>
      <header className={styles.hello}>
        <h1 className={page.title}>
          {greeting()}, {firstName(user.name)}
          <span className={styles.dot}>.</span>
        </h1>
        <ul className={styles.stats} aria-label="Resumo">
          <Stat
            to="/vagas"
            value={profiles.isSuccess && !matchesLoading ? recent.length : null}
            label={recent.length === 1 ? 'vaga nova' : 'vagas novas'}
            tone="var(--coral-400)"
          />
          <Stat
            to="/candidaturas"
            value={applications.isSuccess ? saved.length : null}
            label={saved.length === 1 ? 'salva' : 'salvas'}
            tone="var(--sun-400)"
          />
          <Stat
            to="/candidaturas"
            value={applications.isSuccess ? applied.length : null}
            label="aguardando resposta"
            tone="var(--cobalt-200)"
          />
          <Stat
            to="/candidaturas"
            value={applications.isSuccess ? interviews.length : null}
            label={interviews.length === 1 ? 'entrevista' : 'entrevistas'}
            tone="var(--mint-400)"
          />
        </ul>
      </header>

      {profiles.isError && <ErrorBox error={profiles.error} onRetry={() => profiles.refetch()} />}

      {onboarding && (
        <section className={styles.onboarding} aria-labelledby="comecar">
          <h2 id="comecar" className={styles.sectionTitle}>
            Para começar
          </h2>
          <ol className={styles.steps}>
            <Step
              done={list.length > 0}
              to="/perfis?perfil=novo"
              icon={<IconAdjustments size={20} />}
              title="Crie um perfil"
              text="Diga o que procura: nível, área, modalidade e tecnologias."
            />
            <Step
              done={(skills.data?.length ?? 0) > 0}
              to="/eu"
              icon={<IconUser size={20} />}
              title="Conte o que você sabe"
              text="As suas habilidades mostram o que você já tem em cada vaga."
            />
            <Step
              done={all.length > 0}
              to="/vagas"
              icon={<IconBriefcase size={20} />}
              title="Veja as vagas"
              text={
                canSync(user)
                  ? 'Busque vagas novas e salve as que interessam.'
                  : 'Abra as que combinam com você e salve as que interessam.'
              }
            />
          </ol>
        </section>
      )}

      <div className={styles.grid}>
        <section className={styles.main} aria-labelledby="novas">
          <div className={styles.sectionHead}>
            <h2 id="novas" className={styles.sectionTitle}>
              {recent.length > 0 ? 'Novas para você' : 'Melhores do momento'}
            </h2>
            {picks.length > 0 && (
              <Link to="/vagas" className={styles.more}>
                Todas as vagas <IconArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
          {list.length > 0 && matchesLoading && <SkeletonList rows={4} label="Carregando vagas" />}
          {matchesError && <ErrorBox error={matchesError} />}
          {list.length > 0 && !matchesLoading && picks.length === 0 && !matchesError && (
            <p className={styles.muted}>
              Nenhuma vaga combina com os seus perfis ainda.{' '}
              {canSync(user)
                ? 'Busque vagas novas aqui ao lado.'
                : 'Volte mais tarde ou afrouxe um filtro do perfil.'}
            </p>
          )}
          {list.length === 0 && profiles.isSuccess && (
            <p className={styles.muted}>As vagas aparecem aqui depois que você criar um perfil.</p>
          )}
          {picks.length > 0 && (
            <ul className={styles.cards}>
              {picks.map(({ match, profile, percent }, index) => {
                const place = formatPlace(match.job.city, match.job.state, match.job.workMode)
                return (
                  <li key={match.job.id} style={{ animationDelay: `${index * 40}ms` }}>
                    <Link
                      className={styles.card}
                      to={`/vagas?perfil=${profile.id}&vaga=${match.job.id}`}
                    >
                      <ScoreBadge score={percent} size="md" />
                      <span className={styles.cardMain}>
                        <span className={styles.cardTitle}>{match.job.title}</span>
                        <span className={styles.cardMeta}>
                          {[match.job.company, place].filter(Boolean).join(' · ') || 'Sem detalhes'}
                        </span>
                        <span className={styles.cardFoot}>
                          <span className={styles.profileTag}>{profile.name}</span>
                          {formatDay(match.job.publishedAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <aside className={styles.side}>
          <section className={styles.panel} aria-labelledby="atencao">
            <h2 id="atencao" className={styles.sectionTitle}>
              Pede atenção
            </h2>
            {applications.isSuccess &&
              interviews.length === 0 &&
              saved.length === 0 &&
              applied.length === 0 && <p className={styles.muted}>Nada por enquanto.</p>}
            <ul className={styles.attention}>
              {interviews.map((application) => (
                <li key={application.jobId}>
                  <Link to={`/vagas?perfil=todas&vaga=${application.jobId}`}>
                    <strong>Entrevista:</strong> {application.jobTitle ?? 'vaga'}
                    {application.company && ` · ${application.company}`}
                  </Link>
                </li>
              ))}
              {saved.length > 0 && (
                <li>
                  <Link to="/candidaturas">
                    {saved.length === 1
                      ? '1 vaga salva esperando a sua candidatura'
                      : `${saved.length} vagas salvas esperando a sua candidatura`}
                  </Link>
                </li>
              )}
              {applied.length > 0 && (
                <li>
                  <Link to="/candidaturas">
                    {applied.length === 1
                      ? '1 candidatura aguardando resposta'
                      : `${applied.length} candidaturas aguardando resposta`}
                  </Link>
                </li>
              )}
            </ul>
          </section>

          <section className={styles.panel} aria-labelledby="busca">
            <h2 id="busca" className={styles.sectionTitle}>
              <IconRefresh size={18} aria-hidden="true" /> Busca de vagas
            </h2>
            <LastRuns />
            <SyncButton label="Buscar agora" />
          </section>
        </aside>
      </div>
    </div>
  )
}

function Stat({
  to,
  value,
  label,
  tone,
}: {
  to: string
  value: number | null
  label: string
  tone: string
}) {
  return (
    <li>
      <Link to={to} className={styles.stat} style={{ '--tone': tone } as CSSProperties}>
        <span className={styles.statValue}>{value ?? '–'}</span>
        <span className={styles.statLabel}>{label}</span>
      </Link>
    </li>
  )
}

function Step({
  done,
  to,
  icon,
  title,
  text,
}: {
  done: boolean
  to: string
  icon: ReactNode
  title: string
  text: string
}) {
  return (
    <li className={styles.step} data-done={done || undefined}>
      <span className={styles.stepIcon} aria-hidden="true">
        {done ? <IconCheck size={20} /> : icon}
      </span>
      <span className={styles.stepText}>
        <Link to={to} className={styles.stepTitle}>
          {title}
        </Link>
        <span>{text}</span>
        {done && <span className="visually-hidden">(feito)</span>}
      </span>
    </li>
  )
}

/** A última rodada de cada fonte. */
function LastRuns() {
  const runs = useQuery({ queryKey: syncRunsKey, queryFn: ({ signal }) => listSyncRuns(signal) })
  if (runs.isPending) return null
  if (runs.isError) return <p className={styles.muted}>Não deu para ver as últimas buscas.</p>
  const latest = new Map<string, (typeof runs.data.items)[number]>()
  for (const run of runs.data.items) {
    if (!latest.has(run.source)) latest.set(run.source, run)
  }
  if (latest.size === 0) {
    return <p className={styles.muted}>Nenhuma busca feita ainda.</p>
  }
  return (
    <ul className={styles.runs}>
      {[...latest.values()].map((run) => (
        <li key={run.id}>
          <span className={styles.runSource}>{SOURCES[run.source]}</span>
          <span className={styles.muted}>
            {SYNC_STATUSES[run.status]} · {formatDateTime(run.finishedAt ?? run.startedAt)}
            {run.status === 'SUCCEEDED' && ` · ${run.newCount} novas`}
          </span>
        </li>
      ))}
    </ul>
  )
}
