import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { adminUsersKey, changeUserRole, listAdminUsers, type AdminUser } from '../api/admin'
import { ROLES, options } from '../api/catalog'
import type { Role } from '../api/users'
import { useCurrentUser } from '../state/userContext'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { ErrorBox, SkeletonList } from '../ui/Feedback'
import page from './Page.module.css'
import styles from './UsersPage.module.css'

const PAGE_SIZE = 20

/** Usuários: quem tem conta e o papel de cada um. Só o ADMIN chega aqui. */
export function UsersPage() {
  const user = useCurrentUser()
  const users = useInfiniteQuery({
    queryKey: adminUsersKey,
    queryFn: ({ pageParam, signal }) => listAdminUsers(pageParam, PAGE_SIZE, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })
  const items = users.data?.pages.flatMap((p) => p.items) ?? []
  const total = users.data?.pages[0]?.totalItems ?? 0

  return (
    <div className={page.page}>
      <header className={page.header}>
        <h1 className={page.title}>Usuários</h1>
        <p className={page.lead}>
          Quem tem conta no rumo e o papel de cada pessoa. DEV e ADMIN podem buscar vagas; só ADMIN
          vê esta tela.
        </p>
      </header>

      {users.isPending && <SkeletonList rows={6} label="Carregando usuários" />}
      {users.isError && <ErrorBox error={users.error} onRetry={() => users.refetch()} />}

      {items.length > 0 && (
        <section className={styles.card} aria-label="Lista de usuários">
          <p className={styles.count}>
            {total} {total === 1 ? 'usuário' : 'usuários'}
          </p>
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id}>
                <UserRow item={item} self={item.id === user.id} />
              </li>
            ))}
          </ul>
          {users.hasNextPage && (
            <Button
              className={styles.more}
              loading={users.isFetchingNextPage}
              onClick={() => void users.fetchNextPage()}
            >
              Carregar mais usuários
            </Button>
          )}
        </section>
      )}
    </div>
  )
}

/** Uma pessoa. Escolher outro papel só pergunta; a troca vale depois de confirmar. */
function UserRow({ item, self }: { item: AdminUser; self: boolean }) {
  const queryClient = useQueryClient()
  const [chosen, setChosen] = useState<Role | null>(null)
  const mutation = useMutation({
    mutationFn: (role: Role) => changeUserRole(item.id, role),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminUsersKey })
      setChosen(null)
    },
  })

  return (
    <div className={styles.row}>
      <span className={styles.person}>
        <span className={styles.name}>{item.name}</span>
        <span className={styles.email}>{item.email ?? 'sem e-mail'}</span>
      </span>
      {self ? (
        <span className={styles.self}>
          <Chip tone="highlight">{ROLES[item.role]}</Chip>
          <span className={styles.email}>você</span>
        </span>
      ) : (
        <label>
          <span className="visually-hidden">Papel de {item.name}</span>
          <select
            className={styles.roleSelect}
            value={chosen ?? item.role}
            disabled={mutation.isPending}
            onChange={(event) => {
              const role = event.target.value as Role
              mutation.reset()
              setChosen(role === item.role ? null : role)
            }}
          >
            {options(ROLES).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      )}

      {chosen && (
        <fieldset className={styles.confirm} aria-label={`Trocar o papel de ${item.name}`}>
          <p>
            Trocar o papel de <strong>{item.name}</strong> para <strong>{ROLES[chosen]}</strong>? A
            pessoa vai precisar entrar de novo.
          </p>
          <Button size="sm" loading={mutation.isPending} onClick={() => mutation.mutate(chosen)}>
            Trocar
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={mutation.isPending}
            onClick={() => {
              mutation.reset()
              setChosen(null)
            }}
          >
            Manter
          </Button>
        </fieldset>
      )}
      {mutation.isError && (
        <div className={styles.wide}>
          <ErrorBox
            error={mutation.error}
            overrides={{
              403: 'Só quem é ADMIN pode trocar papéis.',
              409: 'Você não pode trocar o seu próprio papel.',
            }}
          />
        </div>
      )}
      {mutation.isSuccess && !chosen && (
        <output className={`${styles.wide} ${styles.notice}`}>
          Papel trocado. {item.name} precisa entrar de novo.
        </output>
      )}
    </div>
  )
}
