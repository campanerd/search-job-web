import { IconAlertTriangle, IconArrowRight, IconPlus, IconRefresh } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ApiError, describeError } from '../api/http'
import {
  createUser,
  listUsers,
  userColor,
  userInitial,
  usersQueryKey,
  type User,
} from '../api/users'
import { useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { Logo } from '../ui/Logo'
import styles from './WhoPage.module.css'

const NAME_MAX = 100

/** Para onde voltar depois de escolher: a tela que a pessoa tentou abrir, ou Hoje. */
function useReturnPath(): string {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  return from && from !== '/quem' ? from : '/'
}

/** Entrada do app: escolher quem está usando ou criar uma pessoa nova. Sem senha. */
export function WhoPage() {
  const navigate = useNavigate()
  const returnPath = useReturnPath()
  const { state, selectUser } = useUserContext()
  const users = useQuery({ queryKey: usersQueryKey, queryFn: ({ signal }) => listUsers(signal) })
  const [creating, setCreating] = useState(false)

  const choose = (user: User) => {
    selectUser(user)
    navigate(returnPath, { replace: true })
  }

  const currentId = state.status === 'ready' ? state.user.id : null
  const list = users.data ?? []
  const showForm = creating || (users.isSuccess && list.length === 0)

  return (
    <div className={styles.screen}>
      <main className={styles.card}>
        <Logo size={48} withWordmark />
        <header className={styles.header}>
          <h1 className={styles.title}>Quem está buscando?</h1>
          <p className={styles.lead}>
            {users.isSuccess && list.length === 0
              ? 'Ainda não tem ninguém aqui. Comece pelo seu nome: não precisa de senha.'
              : 'Escolha quem vai usar o rumo agora. Não precisa de senha.'}
          </p>
        </header>

        {users.isPending && (
          <ul className={styles.grid} aria-label="Carregando pessoas" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <li key={key} className={styles.skeleton} />
            ))}
          </ul>
        )}

        {users.isError && (
          <div className={styles.error} role="alert">
            <IconAlertTriangle size={20} aria-hidden="true" />
            <p>{describeError(users.error)}</p>
            <Button size="sm" icon={<IconRefresh size={16} />} onClick={() => users.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}

        {users.isSuccess && list.length > 0 && (
          <ul className={styles.grid}>
            {list.map((user, index) => {
              const color = userColor(user.id)
              return (
                <li key={user.id} style={{ animationDelay: `${index * 50}ms` }}>
                  <button
                    type="button"
                    className={styles.person}
                    onClick={() => choose(user)}
                    aria-current={user.id === currentId ? 'true' : undefined}
                  >
                    <span className={styles.avatar} style={color} aria-hidden="true">
                      {userInitial(user.name)}
                    </span>
                    <span className={styles.name}>{user.name}</span>
                  </button>
                </li>
              )
            })}
            {!creating && (
              <li style={{ animationDelay: `${list.length * 50}ms` }}>
                <button
                  type="button"
                  className={`${styles.person} ${styles.add}`}
                  onClick={() => setCreating(true)}
                >
                  <span className={styles.avatar} aria-hidden="true">
                    <IconPlus size={26} />
                  </span>
                  <span className={styles.name}>Nova pessoa</span>
                </button>
              </li>
            )}
          </ul>
        )}

        {showForm && (
          <NewPersonForm
            canCancel={list.length > 0}
            onCancel={() => setCreating(false)}
            onCreated={choose}
          />
        )}
      </main>
    </div>
  )
}

interface NewPersonFormProps {
  canCancel: boolean
  onCancel: () => void
  onCreated: (user: User) => void
}

function NewPersonForm({ canCancel, onCancel, onCreated }: NewPersonFormProps) {
  const queryClient = useQueryClient()
  const inputId = useId()
  const errorId = useId()
  const [name, setName] = useState('')
  const [validation, setValidation] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: createUser,
    onSuccess: async (user) => {
      await queryClient.invalidateQueries({ queryKey: usersQueryKey })
      onCreated(user)
    },
  })

  const serverError =
    mutation.error &&
    describeError(mutation.error, { 409: 'Já existe alguém com esse nome. Escolha outro.' })
  const message = validation ?? serverError
  const isConflict = mutation.error instanceof ApiError && mutation.error.status === 409

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed === '') {
      setValidation('Escreva um nome.')
      return
    }
    if (trimmed.length > NAME_MAX) {
      setValidation(`O nome pode ter até ${NAME_MAX} caracteres.`)
      return
    }
    mutation.mutate(trimmed)
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label htmlFor={inputId} className={styles.label}>
        Como você quer ser chamado?
      </label>
      <div className={styles.formRow}>
        <input
          id={inputId}
          className={styles.input}
          value={name}
          maxLength={NAME_MAX + 20}
          autoComplete="name"
          placeholder="Davi"
          // Abre já com o cursor no campo: é a única coisa a fazer nesta etapa.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? errorId : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setValidation(null)
            if (mutation.isError) mutation.reset()
          }}
        />
        <Button
          type="submit"
          variant="primary"
          loading={mutation.isPending}
          icon={<IconArrowRight size={18} />}
        >
          Entrar
        </Button>
        {canCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
      {message && (
        <p id={errorId} className={styles.fieldError} role={isConflict ? 'alert' : undefined}>
          {message}
        </p>
      )}
    </form>
  )
}
