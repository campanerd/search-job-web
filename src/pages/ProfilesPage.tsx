import {
  IconAdjustments,
  IconDeviceFloppy,
  IconPlus,
  IconSparkles,
  IconTrash,
  IconX,
} from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  AREAS,
  CONTRACT_TYPES,
  LEVELS,
  REQUIREMENTS,
  WORK_MODES,
  options,
  type Requirement,
} from '../api/catalog'
import { updateUser } from '../api/me'
import {
  createProfile,
  deleteProfile,
  getProfileTechnologies,
  listProfiles,
  profileSummary,
  profileTechnologiesKey,
  profilesKey,
  replaceProfileTechnologies,
  suggestProfile,
  updateProfile,
  type Profile,
  type ProfileInput,
  type ProfileSuggestion,
  type ProfileTechnologyInput,
} from '../api/profiles'
import { useCurrentUser, useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { EmptyState, ErrorBox, SkeletonList } from '../ui/Feedback'
import { SelectField, TextAreaField, TextField } from '../ui/Field'
import { TechPicker } from '../ui/TechPicker'
import { ResumeImport } from './ResumeImport'
import page from './Page.module.css'
import styles from './ProfilesPage.module.css'

const NEW = 'novo'
const DEFAULT_WEIGHT = 5

/** Perfis de busca: o que cada busca procura. Lista à esquerda, edição à direita. */
export function ProfilesPage() {
  const user = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const profiles = useQuery({
    queryKey: profilesKey(user.id),
    queryFn: ({ signal }) => listProfiles(signal),
  })

  const list = profiles.data ?? []
  const requested = params.get('perfil')
  const selectedId =
    requested === NEW ? NEW : (list.find((p) => String(p.id) === requested)?.id ?? list[0]?.id)
  const selected = typeof selectedId === 'number' ? list.find((p) => p.id === selectedId) : null

  // Aviso de "salvo" que sobrevive à troca de editor (criar um perfil abre o editor dele).
  const [flash, setFlash] = useState<string | null>(null)
  const select = (id: number | typeof NEW) => {
    setFlash(null)
    setParams({ perfil: String(id) }, { replace: true })
  }
  const onSaved = (saved: Profile, notice: string) => {
    setParams({ perfil: String(saved.id) }, { replace: true })
    setFlash(notice)
  }

  return (
    <div className={page.page}>
      <header className={page.headerRow}>
        <div className={page.header}>
          <h1 className={page.title}>Perfis</h1>
          <p className={page.lead}>
            Cada perfil é uma busca: o que você procura e as tecnologias que contam na nota.
          </p>
        </div>
        <div className={page.actions}>
          <Button variant="primary" icon={<IconPlus size={18} />} onClick={() => select(NEW)}>
            Novo perfil
          </Button>
        </div>
      </header>

      {profiles.isPending && <SkeletonList rows={3} label="Carregando perfis" />}
      {profiles.isError && <ErrorBox error={profiles.error} onRetry={() => profiles.refetch()} />}

      {profiles.isSuccess && list.length === 0 && selectedId !== NEW && (
        <EmptyState
          icon={<IconAdjustments size={22} />}
          title="Você ainda não tem perfis"
          action={
            <Button variant="primary" icon={<IconPlus size={18} />} onClick={() => select(NEW)}>
              Criar o primeiro perfil
            </Button>
          }
        >
          <p>
            Um perfil diz o que você procura (por exemplo, back-end júnior remoto com Java). As
            vagas aparecem ordenadas pelo quanto combinam com ele.
          </p>
        </EmptyState>
      )}

      {profiles.isSuccess && (list.length > 0 || selectedId === NEW) && (
        <div className={styles.layout}>
          <nav aria-label="Seus perfis">
            <ul className={styles.list}>
              {list.map((profile) => (
                <li key={profile.id}>
                  <button
                    type="button"
                    className={styles.item}
                    aria-current={profile.id === selectedId ? 'true' : undefined}
                    onClick={() => select(profile.id)}
                  >
                    <span className={styles.itemName}>{profile.name}</span>
                    <span className={styles.itemMeta}>
                      {profileSummary(profile).join(' · ') || 'Sem filtros'}
                    </span>
                  </button>
                </li>
              ))}
              {selectedId === NEW && (
                <li>
                  <span className={styles.item} aria-current="true">
                    <span className={styles.itemName}>Novo perfil</span>
                    <span className={styles.itemMeta}>ainda não salvo</span>
                  </span>
                </li>
              )}
            </ul>
          </nav>

          {selectedId === NEW ? (
            <ProfileEditor
              key={NEW}
              userId={user.id}
              profile={null}
              technologies={[]}
              notice={null}
              onSaved={onSaved}
              onDeleted={() => setParams({}, { replace: true })}
              onCancel={list.length > 0 ? () => setParams({}, { replace: true }) : undefined}
            />
          ) : (
            selected && (
              <LoadedEditor
                key={selected.id}
                profile={selected}
                notice={flash}
                onSaved={onSaved}
                onDeleted={() => setParams({}, { replace: true })}
              />
            )
          )}
        </div>
      )}
    </div>
  )
}

/** Busca as tecnologias do perfil antes de abrir o editor. */
function LoadedEditor({
  profile,
  notice,
  onSaved,
  onDeleted,
}: {
  profile: Profile
  notice: string | null
  onSaved: (profile: Profile, notice: string) => void
  onDeleted: () => void
}) {
  const technologies = useQuery({
    queryKey: profileTechnologiesKey(profile.id),
    queryFn: ({ signal }) => getProfileTechnologies(profile.id, signal),
  })
  if (technologies.isPending) return <SkeletonList rows={4} label="Carregando o perfil" />
  if (technologies.isError) {
    return <ErrorBox error={technologies.error} onRetry={() => technologies.refetch()} />
  }
  return (
    <ProfileEditor
      userId={profile.userId}
      profile={profile}
      technologies={technologies.data.map(({ name, requirement, weight }) => ({
        name,
        requirement,
        weight,
      }))}
      notice={notice}
      onSaved={onSaved}
      onDeleted={onDeleted}
    />
  )
}

type FormState = Omit<ProfileInput, 'minSalary'> & { minSalary: string }

function toForm(profile: Profile | null): FormState {
  return {
    name: profile?.name ?? '',
    level: profile?.level ?? null,
    area: profile?.area ?? null,
    workMode: profile?.workMode ?? null,
    contractType: profile?.contractType ?? null,
    city: profile?.city ?? '',
    state: profile?.state ?? '',
    minSalary: profile?.minSalary == null ? '' : String(profile.minSalary),
    intent: profile?.intent ?? '',
  }
}

const blankToNull = (value: string | null) => (value && value.trim() !== '' ? value.trim() : null)

interface ProfileEditorProps {
  userId: number
  profile: Profile | null
  technologies: ProfileTechnologyInput[]
  /** Aviso para mostrar ao abrir (o "salvo" de quando o perfil acabou de ser criado). */
  notice: string | null
  onSaved: (profile: Profile, notice: string) => void
  onDeleted: () => void
  onCancel?: () => void
}

function ProfileEditor({
  userId,
  profile,
  technologies: initialTechnologies,
  notice: initialNotice,
  onSaved,
  onDeleted,
  onCancel,
}: ProfileEditorProps) {
  const queryClient = useQueryClient()
  const user = useCurrentUser()
  const { selectUser } = useUserContext()
  /** Resumo que a IA fez do currículo; só vai para o "sobre" se a pessoa marcar. */
  const [summary, setSummary] = useState<string | null>(null)
  const [useSummary, setUseSummary] = useState(false)
  const [form, setForm] = useState<FormState>(() => toForm(profile))
  const [technologies, setTechnologies] = useState(initialTechnologies)
  const [errors, setErrors] = useState<{ name?: string; minSalary?: string }>({})
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [notice, setNotice] = useState<string | null>(initialNotice)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setNotice(null)
  }

  const save = useMutation({
    mutationFn: async (input: ProfileInput) => {
      const saved = profile ? await updateProfile(profile.id, input) : await createProfile(input)
      await replaceProfileTechnologies(
        saved.id,
        technologies.map((technology) => ({
          ...technology,
          weight: technology.requirement === 'PREFERRED' ? technology.weight : null,
        })),
      )
      let message = 'Perfil salvo.'
      if (summary && useSummary) {
        // O perfil já está salvo: uma falha aqui vira aviso, para ninguém criar o perfil de novo.
        try {
          selectUser(await updateUser(user.name, summary))
        } catch {
          message = 'Perfil salvo, mas o texto sobre você não. Tente pela tela Eu.'
        }
      }
      return { saved, message }
    },
    onSuccess: async ({ saved, message }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profilesKey(userId) }),
        queryClient.invalidateQueries({ queryKey: profileTechnologiesKey(saved.id) }),
        queryClient.invalidateQueries({ queryKey: ['matches', saved.id] }),
      ])
      setNotice(message)
      onSaved(saved, message)
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteProfile(profile?.id ?? 0),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: profilesKey(userId) })
      onDeleted()
    },
  })

  /** Põe a sugestão da IA no formulário, sem tirar o que já estava nem salvar. */
  const applySuggestion = (suggestion: ProfileSuggestion) => {
    setForm((current) => ({
      ...current,
      level: suggestion.level ?? current.level,
      area: suggestion.area ?? current.area,
      workMode: suggestion.workMode ?? current.workMode,
      contractType: suggestion.contractType ?? current.contractType,
    }))
    setTechnologies((current) => {
      const taken = new Set(current.map((t) => t.name.toLocaleLowerCase('pt-BR')))
      const added = suggestion.technologies
        .filter((t) => !taken.has(t.name.toLocaleLowerCase('pt-BR')))
        .map((t) => ({
          name: t.name,
          requirement: t.requirement,
          weight: t.requirement === 'PREFERRED' ? DEFAULT_WEIGHT : null,
        }))
      return [...current, ...added]
    })
    setNotice('A IA preencheu o formulário. Revise e salve para valer.')
  }

  const suggest = useMutation({
    mutationFn: () => suggestProfile(profile?.id ?? 0),
    onSuccess: applySuggestion,
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const name = form.name.trim()
    const nextErrors: typeof errors = {}
    if (name === '') nextErrors.name = 'Dê um nome ao perfil.'
    else if (name.length > 100) nextErrors.name = 'O nome pode ter até 100 caracteres.'
    const salary = form.minSalary.trim()
    if (salary !== '' && !/^\d+$/.test(salary)) {
      nextErrors.minSalary = 'Use só números, sem pontos (ex.: 4000).'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    save.mutate({
      name,
      level: form.level,
      area: form.area,
      workMode: form.workMode,
      contractType: form.contractType,
      city: blankToNull(form.city),
      state: blankToNull(form.state),
      minSalary: salary === '' ? null : Number(salary),
      intent: blankToNull(form.intent),
    })
  }

  const updateTechnology = (index: number, change: Partial<ProfileTechnologyInput>) => {
    setTechnologies((current) =>
      current.map((technology, i) => (i === index ? { ...technology, ...change } : technology)),
    )
    setNotice(null)
  }

  const savedIntent = profile?.intent?.trim() ?? ''
  const intentChanged = (form.intent ?? '').trim() !== savedIntent

  return (
    <form className={styles.editor} onSubmit={submit} noValidate aria-label="Editar perfil">
      {!profile && (
        <ResumeImport
          onSuggestion={(suggestion) => {
            applySuggestion(suggestion)
            setSummary(suggestion.summary)
            setUseSummary(false)
          }}
        />
      )}
      {summary && (
        <section className={styles.block} aria-labelledby="resumo">
          <h2 id="resumo" className={styles.blockTitle}>
            Resumo do currículo
          </h2>
          <p>{summary}</p>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={useSummary}
              onChange={(event) => setUseSummary(event.target.checked)}
            />
            <span>
              Usar este resumo no texto “sobre você” ao salvar
              {user.about ? ' (substitui o texto atual)' : ''}
            </span>
          </label>
        </section>
      )}

      <section className={styles.block}>
        <TextField
          label="Nome do perfil"
          value={form.name}
          maxLength={120}
          placeholder="Ex.: Back-end Java júnior"
          error={errors.name}
          onChange={(event) => set('name', event.target.value)}
        />
        <TextAreaField
          label="O que você procura, com as suas palavras"
          value={form.intent ?? ''}
          maxLength={4000}
          rows={3}
          placeholder="Ex.: primeira vaga de back-end com Java e Spring, remota ou em São Paulo."
          hint="A IA lê este texto para sugerir os filtros e as tecnologias."
          onChange={(event) => set('intent', event.target.value)}
        />
        <div className={styles.aiRow}>
          <Button
            variant="ai"
            size="sm"
            icon={<IconSparkles size={16} />}
            loading={suggest.isPending}
            disabled={!profile || savedIntent === '' || intentChanged}
            onClick={() => suggest.mutate()}
          >
            Sugerir com IA
          </Button>
          <span className={styles.aiHint}>
            {!profile
              ? 'Salve o perfil primeiro para pedir sugestões.'
              : savedIntent === '' || intentChanged
                ? 'Escreva o que procura e salve para a IA ler.'
                : 'Preenche filtros e tecnologias; nada é salvo sem você.'}
          </span>
        </div>
        {suggest.isError && <ErrorBox error={suggest.error} />}
      </section>

      <section className={styles.block} aria-labelledby="filtros">
        <h2 id="filtros" className={styles.blockTitle}>
          Filtros
        </h2>
        <p className={styles.blockLead}>Vaga que não bate com um filtro preenchido não aparece.</p>
        <div className={styles.grid}>
          <SelectField
            label="Nível"
            value={form.level}
            options={options(LEVELS)}
            emptyLabel="Qualquer"
            onChange={(value) => set('level', value)}
          />
          <SelectField
            label="Área"
            value={form.area}
            options={options(AREAS)}
            emptyLabel="Qualquer"
            onChange={(value) => set('area', value)}
          />
          <SelectField
            label="Modalidade"
            value={form.workMode}
            options={options(WORK_MODES)}
            emptyLabel="Qualquer"
            onChange={(value) => set('workMode', value)}
          />
          <SelectField
            label="Contrato"
            value={form.contractType}
            options={options(CONTRACT_TYPES)}
            emptyLabel="Qualquer"
            onChange={(value) => set('contractType', value)}
          />
          <TextField
            label="Cidade"
            value={form.city ?? ''}
            maxLength={100}
            onChange={(event) => set('city', event.target.value)}
          />
          <TextField
            label="Estado"
            value={form.state ?? ''}
            maxLength={100}
            placeholder="Ex.: SP"
            onChange={(event) => set('state', event.target.value)}
          />
          <TextField
            label="Salário mínimo"
            value={form.minSalary}
            inputMode="numeric"
            placeholder="Ex.: 4000"
            error={errors.minSalary}
            onChange={(event) => set('minSalary', event.target.value)}
          />
        </div>
      </section>

      <section className={styles.block} aria-labelledby="tecnologias">
        <h2 id="tecnologias" className={styles.blockTitle}>
          Tecnologias
        </h2>
        <p className={styles.blockLead}>
          <strong>Obrigatória</strong> tira a vaga que não tem; <strong>Evitar</strong> tira a que
          tem; <strong>Desejável</strong> soma o peso na nota.
        </p>
        {technologies.length > 0 && (
          <ul className={styles.techList}>
            {technologies.map((technology, index) => (
              <li key={technology.name} className={styles.techRow}>
                <span className={styles.techName}>{technology.name}</span>
                <label className={styles.inline}>
                  <span className="visually-hidden">Como conta {technology.name}</span>
                  <select
                    className={styles.smallSelect}
                    value={technology.requirement}
                    onChange={(event) => {
                      const requirement = event.target.value as Requirement
                      updateTechnology(index, {
                        requirement,
                        weight:
                          requirement === 'PREFERRED'
                            ? (technology.weight ?? DEFAULT_WEIGHT)
                            : technology.weight,
                      })
                    }}
                  >
                    {options(REQUIREMENTS).map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </select>
                </label>
                {technology.requirement === 'PREFERRED' ? (
                  <label className={styles.weight}>
                    <span aria-hidden="true">peso</span>
                    <span className="visually-hidden">Peso de {technology.name}, de 1 a 10</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      className={styles.weightInput}
                      value={technology.weight ?? DEFAULT_WEIGHT}
                      onChange={(event) => {
                        const weight = Math.min(10, Math.max(1, Number(event.target.value) || 1))
                        updateTechnology(index, { weight })
                      }}
                    />
                  </label>
                ) : (
                  <span className={styles.weightPlaceholder} />
                )}
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Tirar ${technology.name}`}
                  onClick={() => {
                    setTechnologies((current) => current.filter((_, i) => i !== index))
                    setNotice(null)
                  }}
                >
                  <IconX size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {!technologies.some((technology) => technology.requirement === 'PREFERRED') && (
          <Chip tone="muted">Sem tecnologias desejáveis, as vagas ficam sem nota.</Chip>
        )}
        <TechPicker
          label="Acrescentar tecnologia"
          taken={technologies.map((technology) => technology.name)}
          onAdd={(name) => {
            setTechnologies((current) => [
              ...current,
              { name, requirement: 'PREFERRED', weight: DEFAULT_WEIGHT },
            ])
            setNotice(null)
          }}
        />
      </section>

      {save.isError && (
        <ErrorBox
          error={save.error}
          overrides={{ 409: 'Você já tem um perfil com esse nome. Escolha outro.' }}
        />
      )}
      {remove.isError && <ErrorBox error={remove.error} />}

      <footer className={styles.footer}>
        <Button
          type="submit"
          variant="primary"
          icon={<IconDeviceFloppy size={18} />}
          loading={save.isPending}
        >
          {profile ? 'Salvar perfil' : 'Criar perfil'}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        {notice && (
          <output className={styles.notice} aria-live="polite">
            {notice}
          </output>
        )}
        {profile && (
          <div className={styles.danger}>
            {profile && !confirmDelete && (
              <Link className={styles.link} to={`/vagas?perfil=${profile.id}`}>
                Ver vagas deste perfil
              </Link>
            )}
            {confirmDelete ? (
              <>
                <span>Apagar “{profile.name}”?</span>
                <Button size="sm" loading={remove.isPending} onClick={() => remove.mutate()}>
                  Apagar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Manter
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                icon={<IconTrash size={16} />}
                onClick={() => setConfirmDelete(true)}
              >
                Apagar
              </Button>
            )}
          </div>
        )}
      </footer>
    </form>
  )
}
