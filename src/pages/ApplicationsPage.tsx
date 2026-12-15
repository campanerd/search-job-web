import { IconLayoutKanban, IconNote } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import {
  applicationsKey,
  deleteApplication,
  listApplications,
  saveApplication,
  type Application,
} from '../api/applications'
import { APPLICATION_STATUSES, options, type ApplicationStatus } from '../api/catalog'
import { formatDay } from '../lib/format'
import { useCurrentUser } from '../state/userContext'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { EmptyState, ErrorBox, SkeletonList } from '../ui/Feedback'
import page from './Page.module.css'
import styles from './ApplicationsPage.module.css'

interface Column {
  id: string
  title: string
  statuses: ApplicationStatus[]
  /** Cor da coluna (do sistema visual). */
  accent: string
  onAccent: string
}

const COLUMNS: Column[] = [
  {
    id: 'salvas',
    title: 'Salvas',
    statuses: ['SAVED'],
    accent: 'var(--sun-400)',
    onAccent: 'var(--sun-900)',
  },
  {
    id: 'candidatei',
    title: 'Candidatei',
    statuses: ['APPLIED'],
    accent: 'var(--cobalt-200)',
    onAccent: 'var(--cobalt-800)',
  },
  {
    id: 'entrevista',
    title: 'Entrevista',
    statuses: ['INTERVIEW'],
    accent: 'var(--coral-400)',
    onAccent: 'var(--ink)',
  },
  {
    id: 'encerradas',
    title: 'Encerradas',
    statuses: ['REJECTED', 'DISCARDED'],
    accent: 'var(--sand-100)',
    onAccent: 'var(--sand-800)',
  },
]

/** Candidaturas: um quadro do que foi salvo até a entrevista. */
export function ApplicationsPage() {
  const user = useCurrentUser()
  const applications = useQuery({
    queryKey: applicationsKey(user.id),
    queryFn: ({ signal }) => listApplications(user.id, signal),
  })
  const list = applications.data ?? []

  return (
    <div className={page.page}>
      <header className={page.header}>
        <h1 className={page.title}>Candidaturas</h1>
        <p className={page.lead}>
          Do que você salvou até a entrevista. Mude a coluna pela situação de cada card.
        </p>
      </header>

      {applications.isPending && <SkeletonList rows={4} label="Carregando candidaturas" />}
      {applications.isError && (
        <ErrorBox error={applications.error} onRetry={() => applications.refetch()} />
      )}
      {applications.isSuccess && list.length === 0 && (
        <EmptyState
          icon={<IconLayoutKanban size={22} />}
          title="Nada no quadro ainda"
          action={<Link to="/vagas">Ver as vagas</Link>}
        >
          <p>
            Em cada vaga há o campo <strong>Situação</strong>: escolha “Salva” para guardar e
            “Candidatei” quando enviar o currículo. Elas aparecem aqui.
          </p>
        </EmptyState>
      )}
      {applications.isSuccess && list.length > 0 && (
        <div className={styles.board}>
          {COLUMNS.map((column) => {
            const cards = list
              .filter((application) => column.statuses.includes(application.status))
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            return (
              <section
                key={column.id}
                className={styles.column}
                aria-labelledby={`coluna-${column.id}`}
              >
                <h2
                  id={`coluna-${column.id}`}
                  className={styles.columnTitle}
                  style={{ background: column.accent, color: column.onAccent }}
                >
                  {column.title}
                  <span className={styles.columnCount}>{cards.length}</span>
                </h2>
                {cards.length === 0 ? (
                  <p className={styles.emptyColumn}>Nada aqui.</p>
                ) : (
                  <ul className={styles.cards}>
                    {cards.map((application) => (
                      <li key={application.jobId}>
                        <ApplicationCard application={application} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ApplicationCard({ application }: { application: Application }) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [notes, setNotes] = useState(application.notes ?? '')
  const [confirmRemove, setConfirmRemove] = useState(false)

  const refresh = () => queryClient.invalidateQueries({ queryKey: applicationsKey(user.id) })
  const save = useMutation({
    mutationFn: (change: { status: ApplicationStatus; notes: string | null }) =>
      saveApplication(user.id, application.jobId, change.status, change.notes),
    onSuccess: async () => {
      setEditing(false)
      await refresh()
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteApplication(user.id, application.jobId),
    onSuccess: refresh,
  })

  const title = application.jobTitle ?? 'Vaga removida'
  return (
    <article className={styles.card} aria-label={title}>
      <Link className={styles.cardTitle} to={`/vagas?perfil=todas&vaga=${application.jobId}`}>
        {title}
      </Link>
      {application.company && <p className={styles.company}>{application.company}</p>}
      <p className={styles.dates}>
        {application.appliedAt
          ? `Candidatei ${formatDay(application.appliedAt)}`
          : `Atualizada ${formatDay(application.updatedAt)}`}
        {(application.status === 'REJECTED' || application.status === 'DISCARDED') && (
          <>
            {' '}
            <Chip tone="muted">{APPLICATION_STATUSES[application.status]}</Chip>
          </>
        )}
      </p>

      {editing ? (
        <div className={styles.notesEditor}>
          <label htmlFor={`notas-${application.jobId}`} className="visually-hidden">
            Anotações sobre {title}
          </label>
          <textarea
            id={`notas-${application.jobId}`}
            className={styles.notesInput}
            value={notes}
            maxLength={5000}
            rows={4}
            placeholder="Contato, próxima etapa, impressões…"
            onChange={(event) => setNotes(event.target.value)}
          />
          <div className={styles.cardActions}>
            <Button
              size="sm"
              variant="primary"
              loading={save.isPending}
              onClick={() =>
                save.mutate({ status: application.status, notes: notes.trim() || null })
              }
            >
              Salvar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setNotes(application.notes ?? '')
                setEditing(false)
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        application.notes && <p className={styles.notes}>{application.notes}</p>
      )}

      {(save.isError || remove.isError) && <ErrorBox error={save.error ?? remove.error} />}

      {!editing && (
        <div className={styles.cardActions}>
          <label className={styles.move}>
            <span className="visually-hidden">Situação de {title}</span>
            <select
              className={styles.moveSelect}
              value={application.status}
              disabled={save.isPending}
              onChange={(event) =>
                save.mutate({
                  status: event.target.value as ApplicationStatus,
                  notes: application.notes,
                })
              }
            >
              {options(APPLICATION_STATUSES).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={`Anotações de ${title}`}
            title="Anotações"
            onClick={() => setEditing(true)}
          >
            <IconNote size={16} aria-hidden="true" />
          </button>
          {confirmRemove ? (
            <span className={styles.confirm}>
              <Button size="sm" loading={remove.isPending} onClick={() => remove.mutate()}>
                Tirar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmRemove(false)}>
                Manter
              </Button>
            </span>
          ) : (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => setConfirmRemove(true)}
            >
              Tirar do quadro
            </button>
          )}
        </div>
      )}
    </article>
  )
}
