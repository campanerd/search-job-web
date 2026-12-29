import { IconAdjustments, IconBriefcase, IconSearch } from '@tabler/icons-react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { applicationsKey, listApplications, type Application } from '../api/applications'
import {
  APPLICATION_STATUSES,
  JOB_SORTS,
  LEVELS,
  WORK_MODES,
  options,
  type JobSort,
  type Level,
  type WorkMode,
} from '../api/catalog'
import { jobsKey, listJobs, type Job, type JobFilter } from '../api/jobs'
import {
  fitPercent,
  getProfileTechnologies,
  listProfiles,
  matchesKey,
  maxScore,
  profileTechnologiesKey,
  profilesKey,
  searchProfileJobs,
  type Profile,
} from '../api/profiles'
import { canSync } from '../api/users'
import { formatDay, formatPlace, isRecent } from '../lib/format'
import { useCurrentUser } from '../state/userContext'
import { SyncButton } from '../sync/SyncButton'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { EmptyState, ErrorBox, SkeletonList } from '../ui/Feedback'
import { SelectField, TextField } from '../ui/Field'
import { ScoreBadge } from '../ui/ScoreBadge'
import { JobDetail } from './JobDetail'
import page from './Page.module.css'
import styles from './JobsPage.module.css'

const ALL = 'todas'
const PAGE_SIZE = 30
/** Valor de `ordem` na URL para as mais recentes; sem ele, vale o melhor encaixe. */
const NEWEST = 'recentes'

/** Vagas: a lista de um perfil (pelo encaixe ou pela data) ou todas, com o detalhe ao lado. */
export function JobsPage() {
  const user = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const profiles = useQuery({
    queryKey: profilesKey(user.id),
    queryFn: ({ signal }) => listProfiles(signal),
  })
  const list = profiles.data ?? []
  const requested = params.get('perfil')
  const profile =
    requested === ALL ? null : (list.find((p) => String(p.id) === requested) ?? list[0] ?? null)
  const jobParam = Number(params.get('vaga'))
  const selectedJob = Number.isInteger(jobParam) && jobParam > 0 ? jobParam : null

  const sort: JobSort = params.get('ordem') === NEWEST ? 'NEWEST' : 'SCORE'

  const changeSort = (next: JobSort) => {
    // Sem a vaga aberta: o detalhe passa a ser o da primeira da nova ordem.
    const query = new URLSearchParams(params)
    query.delete('vaga')
    if (next === 'NEWEST') query.set('ordem', NEWEST)
    else query.delete('ordem')
    setParams(query, { replace: true })
  }

  const selectJob = (id: number) => {
    const next = new URLSearchParams(params)
    next.set('vaga', String(id))
    setParams(next, { replace: true })
  }

  return (
    <div className={page.page}>
      <header className={page.headerRow}>
        <div className={page.header}>
          <h1 className={page.title}>Vagas</h1>
          <p className={page.lead}>
            {profile
              ? `As vagas que passam nos filtros do perfil, ${
                  sort === 'NEWEST'
                    ? 'das mais novas para as mais antigas.'
                    : 'da que mais combina para a que menos.'
                }`
              : 'Todas as vagas guardadas, das mais novas para as mais antigas.'}
          </p>
        </div>
        <div className={page.actions}>
          <SyncButton profileIds={profile ? [profile.id] : undefined} />
        </div>
      </header>

      {profiles.isPending && <SkeletonList rows={6} label="Carregando" />}
      {profiles.isError && <ErrorBox error={profiles.error} onRetry={() => profiles.refetch()} />}

      {profiles.isSuccess && (
        <>
          <nav className={styles.tabs} aria-label="Perfil da busca">
            {list.map((item) => (
              <Link
                key={item.id}
                to={`?perfil=${item.id}${sort === 'NEWEST' ? `&ordem=${NEWEST}` : ''}`}
                className={styles.tab}
                aria-current={profile?.id === item.id ? 'page' : undefined}
              >
                {item.name}
              </Link>
            ))}
            <Link
              to={`?perfil=${ALL}`}
              className={styles.tab}
              aria-current={profile === null ? 'page' : undefined}
            >
              Todas as vagas
            </Link>
            <Link
              to={list.length === 0 ? '/perfis?perfil=novo' : '/perfis'}
              className={styles.edit}
            >
              <IconAdjustments size={16} aria-hidden="true" />
              {list.length === 0 ? 'Criar um perfil' : 'Editar perfis'}
            </Link>
          </nav>

          {profile ? (
            <ProfileJobs
              key={profile.id}
              profile={profile}
              sort={sort}
              onSortChange={changeSort}
              selectedJob={selectedJob}
              onSelect={selectJob}
            />
          ) : (
            <AllJobs selectedJob={selectedJob} onSelect={selectJob} />
          )}
        </>
      )}
    </div>
  )
}

interface ListProps {
  selectedJob: number | null
  onSelect: (id: number) => void
}

/** Situação de cada vaga para a pessoa (salva, candidatei...), por id da vaga. */
function useApplicationsByJob(): Map<number, Application> {
  const user = useCurrentUser()
  const applications = useQuery({
    queryKey: applicationsKey(user.id),
    queryFn: ({ signal }) => listApplications(signal),
  })
  return new Map((applications.data ?? []).map((application) => [application.jobId, application]))
}

interface ProfileJobsProps extends ListProps {
  profile: Profile
  sort: JobSort
  onSortChange: (sort: JobSort) => void
}

function ProfileJobs({ profile, sort, onSortChange, selectedJob, onSelect }: ProfileJobsProps) {
  const user = useCurrentUser()
  const technologies = useQuery({
    queryKey: profileTechnologiesKey(profile.id),
    queryFn: ({ signal }) => getProfileTechnologies(profile.id, signal),
  })
  const matches = useInfiniteQuery({
    queryKey: matchesKey(profile.id, sort),
    queryFn: ({ pageParam, signal }) =>
      searchProfileJobs(profile.id, sort, pageParam, PAGE_SIZE, signal),
    // Ao trocar a ordem, a lista anterior fica na tela até a nova chegar.
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })
  const applications = useApplicationsByJob()
  const max = maxScore(technologies.data ?? [])
  const items = matches.data?.pages.flatMap((p) => p.items) ?? []
  const total = matches.data?.pages[0]?.totalItems ?? 0
  const current = selectedJob ?? items[0]?.job.id ?? null
  const currentMatch = items.find((item) => item.job.id === current)

  if (matches.isPending) return <SkeletonList rows={8} label="Carregando vagas" />
  if (matches.isError) return <ErrorBox error={matches.error} onRetry={() => matches.refetch()} />

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<IconBriefcase size={22} />}
        title="Nenhuma vaga passou nos filtros deste perfil"
        action={
          <div className={page.actions}>
            <SyncButton profileIds={[profile.id]} />
            <Link to={`/perfis?perfil=${profile.id}`}>Ajustar o perfil</Link>
          </div>
        }
      >
        <p>
          {canSync(user) ? 'Busque vagas novas nas fontes ligadas, ou afrouxe' : 'Afrouxe'} um
          filtro (uma tecnologia obrigatória, a cidade, o salário).
        </p>
      </EmptyState>
    )
  }

  return (
    <Workspace
      count={total}
      filters={
        <div className={styles.filters}>
          <SelectField
            label="Ordem"
            value={sort}
            options={options(JOB_SORTS)}
            onChange={(value) => value && onSortChange(value)}
          />
        </div>
      }
      detail={
        current !== null && (
          <JobDetail
            key={current}
            jobId={current}
            match={currentMatch}
            percent={currentMatch ? fitPercent(currentMatch, max) : undefined}
          />
        )
      }
      list={
        <>
          {max === 0 && (
            <p className={styles.tip}>
              Marque tecnologias como <strong>desejáveis</strong> no perfil para as vagas ganharem
              nota.
            </p>
          )}
          <ul className={styles.list}>
            {items.map((match) => (
              <li key={match.job.id}>
                <JobRow
                  job={match.job}
                  percent={fitPercent(match, max)}
                  matched={[...match.matchedRequired, ...match.matchedPreferred]}
                  application={applications.get(match.job.id)}
                  selected={match.job.id === current}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
          {matches.hasNextPage && (
            <Button
              className={styles.more}
              loading={matches.isFetchingNextPage}
              onClick={() => void matches.fetchNextPage()}
            >
              Carregar mais vagas
            </Button>
          )}
        </>
      }
    />
  )
}

/** O valor só muda depois de `delay` ms sem mudança. */
function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function AllJobs({ selectedJob, onSelect }: ListProps) {
  const user = useCurrentUser()
  const [title, setTitle] = useState('')
  const [level, setLevel] = useState<Level | null>(null)
  const [workMode, setWorkMode] = useState<WorkMode | null>(null)
  const debouncedTitle = useDebounced(title.trim(), 300)
  const filter: JobFilter = {
    title: debouncedTitle || undefined,
    level: level ?? undefined,
    workMode: workMode ?? undefined,
  }
  const jobs = useInfiniteQuery({
    queryKey: jobsKey(filter),
    queryFn: ({ pageParam, signal }) => listJobs(filter, pageParam, PAGE_SIZE, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })
  const applications = useApplicationsByJob()
  const items = jobs.data?.pages.flatMap((p) => p.items) ?? []
  const total = jobs.data?.pages[0]?.totalItems ?? 0
  const current = selectedJob ?? items[0]?.id ?? null

  return (
    <Workspace
      count={jobs.isSuccess ? total : null}
      filters={
        <div className={styles.filters}>
          <TextField
            label="Título"
            type="search"
            value={title}
            placeholder="Ex.: Java"
            onChange={(event) => setTitle(event.target.value)}
          />
          <SelectField
            label="Nível"
            value={level}
            options={options(LEVELS)}
            emptyLabel="Qualquer"
            onChange={setLevel}
          />
          <SelectField
            label="Modalidade"
            value={workMode}
            options={options(WORK_MODES)}
            emptyLabel="Qualquer"
            onChange={setWorkMode}
          />
        </div>
      }
      detail={current !== null && <JobDetail key={current} jobId={current} />}
      list={
        <>
          {jobs.isPending && <SkeletonList rows={8} label="Carregando vagas" />}
          {jobs.isError && <ErrorBox error={jobs.error} onRetry={() => jobs.refetch()} />}
          {jobs.isSuccess && items.length === 0 && (
            <EmptyState icon={<IconSearch size={22} />} title="Nenhuma vaga encontrada">
              <p>
                {filter.title || filter.level || filter.workMode
                  ? 'Tente outro título ou tire um filtro.'
                  : canSync(user)
                    ? 'O banco ainda não tem vagas. Use “Buscar vagas novas” lá em cima.'
                    : 'Ainda não há vagas guardadas. Volte mais tarde.'}
              </p>
            </EmptyState>
          )}
          {items.length > 0 && (
            <ul className={styles.list}>
              {items.map((job) => (
                <li key={job.id}>
                  <JobRow
                    job={job}
                    application={applications.get(job.id)}
                    selected={job.id === current}
                    onSelect={onSelect}
                  />
                </li>
              ))}
            </ul>
          )}
          {jobs.hasNextPage && (
            <Button
              className={styles.more}
              loading={jobs.isFetchingNextPage}
              onClick={() => void jobs.fetchNextPage()}
            >
              Carregar mais vagas
            </Button>
          )}
        </>
      }
    />
  )
}

interface WorkspaceProps {
  count: number | null
  filters?: ReactNode
  list: ReactNode
  detail: ReactNode
}

/** Lista e detalhe lado a lado; em telas estreitas, um embaixo do outro. */
function Workspace({ count, filters, list, detail }: WorkspaceProps) {
  const detailRef = useRef<HTMLDivElement>(null)
  return (
    <div className={styles.workspace}>
      <section className={styles.listColumn} aria-label="Lista de vagas">
        {filters}
        {count !== null && (
          <p className={styles.count}>
            {count} {count === 1 ? 'vaga' : 'vagas'}
          </p>
        )}
        <div
          onClickCapture={() => {
            // No celular o detalhe fica embaixo: leva a pessoa até ele.
            if (window.matchMedia?.('(max-width: 960px)').matches) {
              setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
            }
          }}
        >
          {list}
        </div>
      </section>
      <div ref={detailRef} className={styles.detailColumn}>
        {detail || <p className={styles.placeholder}>Escolha uma vaga para ver o detalhe.</p>}
      </div>
    </div>
  )
}

interface JobRowProps {
  job: Job
  /** Encaixe de 0 a 100; `undefined` quando a lista não é de um perfil. */
  percent?: number | null
  matched?: string[]
  application?: Application
  selected: boolean
  onSelect: (id: number) => void
}

/** Uma linha da lista: nota, título, empresa, onde e quando. */
function JobRow({ job, percent, matched = [], application, selected, onSelect }: JobRowProps) {
  const place = formatPlace(job.city, job.state, job.workMode)
  return (
    <button
      type="button"
      className={styles.row}
      aria-current={selected ? 'true' : undefined}
      onClick={() => onSelect(job.id)}
    >
      {percent !== undefined && <ScoreBadge score={percent} size="sm" />}
      <span className={styles.rowMain}>
        <span className={styles.rowTitle}>{job.title}</span>
        <span className={styles.rowMeta}>
          {[job.company, place, job.level && LEVELS[job.level]].filter(Boolean).join(' · ') ||
            'Sem detalhes'}
        </span>
        {(matched.length > 0 || application || isRecent(job.publishedAt) || !job.active) && (
          <span className={styles.rowChips}>
            {isRecent(job.publishedAt) && <Chip tone="new">Nova</Chip>}
            {!job.active && <Chip tone="muted">Encerrada</Chip>}
            {application && (
              <Chip tone="highlight">{APPLICATION_STATUSES[application.status]}</Chip>
            )}
            {matched.slice(0, 3).map((name) => (
              <span key={name} className={styles.tech}>
                {name}
              </span>
            ))}
            {matched.length > 3 && <span className={styles.tech}>+{matched.length - 3}</span>}
          </span>
        )}
      </span>
      <span className={styles.rowDay}>{formatDay(job.publishedAt)}</span>
    </button>
  )
}
