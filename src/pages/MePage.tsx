import { IconDeviceFloppy, IconX } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { SKILL_LEVELS, options, type SkillLevel } from '../api/catalog'
import { getSkills, replaceSkills, skillsKey, updateUser, type Skill } from '../api/me'
import { usersQueryKey, userColor, userInitial } from '../api/users'
import { useCurrentUser, useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { ErrorBox, SkeletonList } from '../ui/Feedback'
import { TextAreaField, TextField } from '../ui/Field'
import { TechPicker } from '../ui/TechPicker'
import page from './Page.module.css'
import styles from './MePage.module.css'

/** Eu: quem é a pessoa e o que ela sabe. A IA usa isto para analisar vagas e escrever respostas. */
export function MePage() {
  const user = useCurrentUser()
  const skills = useQuery({
    queryKey: skillsKey(user.id),
    queryFn: ({ signal }) => getSkills(signal),
  })

  return (
    <div className={page.page}>
      <header className={styles.hero}>
        <span className={styles.avatar} style={userColor(user.id)} aria-hidden="true">
          {userInitial(user.name)}
        </span>
        <div className={page.header}>
          <h1 className={page.title}>{user.name}</h1>
          <p className={page.lead}>
            O que você sabe fazer. A nota das vagas usa os seus perfis; a IA usa esta página para
            comparar requisitos e escrever rascunhos sem inventar.
          </p>
        </div>
      </header>

      {/* Trocou a pessoa: os dois formulários recomeçam com os dados dela. */}
      <div key={user.id} className={styles.columns}>
        <AboutForm />
        {skills.isPending && <SkeletonList rows={4} label="Carregando habilidades" />}
        {skills.isError && <ErrorBox error={skills.error} onRetry={() => skills.refetch()} />}
        {skills.isSuccess && <SkillsForm initial={skills.data} />}
      </div>
    </div>
  )
}

function AboutForm() {
  const user = useCurrentUser()
  const { selectUser } = useUserContext()
  const queryClient = useQueryClient()
  const [name, setName] = useState(user.name)
  const [about, setAbout] = useState(user.about ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const mutation = useMutation({
    mutationFn: () => updateUser(name.trim(), about.trim() || null),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: usersQueryKey })
      selectUser(updated)
      setSaved(true)
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (name.trim() === '') {
      setError('Escreva um nome.')
      return
    }
    setError(null)
    mutation.mutate()
  }

  return (
    <form className={styles.card} onSubmit={submit} noValidate aria-labelledby="sobre">
      <h2 id="sobre" className={styles.cardTitle}>
        Sobre você
      </h2>
      <TextField
        label="Nome"
        value={name}
        maxLength={100}
        autoComplete="name"
        error={error}
        onChange={(event) => {
          setName(event.target.value)
          setSaved(false)
        }}
      />
      <TextAreaField
        label="Um pouco sobre você"
        value={about}
        maxLength={4000}
        rows={7}
        placeholder="Formação, projetos, experiências, o que você está estudando…"
        hint={`${about.length} de 4000 caracteres. A IA só afirma o que estiver aqui ou nas habilidades.`}
        onChange={(event) => {
          setAbout(event.target.value)
          setSaved(false)
        }}
      />
      {mutation.isError && (
        <ErrorBox error={mutation.error} overrides={{ 409: 'Já existe alguém com esse nome.' }} />
      )}
      <div className={styles.footer}>
        <Button
          type="submit"
          variant="primary"
          icon={<IconDeviceFloppy size={18} />}
          loading={mutation.isPending}
        >
          Salvar
        </Button>
        {saved && <output className={styles.notice}>Salvo.</output>}
      </div>
    </form>
  )
}

type SkillDraft = Pick<Skill, 'name' | 'level'>

function SkillsForm({ initial }: { initial: Skill[] }) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const [skills, setSkills] = useState<SkillDraft[]>(() =>
    initial.map(({ name, level }) => ({ name, level })),
  )
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)

  const change = (next: SkillDraft[]) => {
    setSkills(next)
    setDirty(true)
    setSaved(false)
  }

  const mutation = useMutation({
    mutationFn: () => replaceSkills(skills),
    onSuccess: async (result) => {
      // A lista volta do back com a grafia que ele guardou ("java" pode virar "Java").
      setSkills(result.map(({ name, level }) => ({ name, level })))
      setDirty(false)
      setSaved(true)
      queryClient.setQueryData(skillsKey(user.id), result)
      await queryClient.invalidateQueries({ queryKey: ['analysis'] })
    },
  })

  return (
    <section className={styles.card} aria-labelledby="habilidades">
      <h2 id="habilidades" className={styles.cardTitle}>
        Habilidades <span className={styles.count}>{skills.length}</span>
      </h2>
      {skills.length === 0 ? (
        <p className={styles.muted}>
          Nenhuma ainda. Acrescente as tecnologias que você conhece, mesmo as que está estudando.
        </p>
      ) : (
        <ul className={styles.skills}>
          {skills.map((skill, index) => (
            <li key={skill.name} className={styles.skill}>
              <span className={styles.skillName}>{skill.name}</span>
              <label className={styles.inline}>
                <span className="visually-hidden">Nível em {skill.name}</span>
                <select
                  className={styles.levelSelect}
                  value={skill.level}
                  data-level={skill.level}
                  onChange={(event) =>
                    change(
                      skills.map((item, i) =>
                        i === index ? { ...item, level: event.target.value as SkillLevel } : item,
                      ),
                    )
                  }
                >
                  {options(SKILL_LEVELS).map(([value, text]) => (
                    <option key={value} value={value}>
                      {text}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className={styles.remove}
                aria-label={`Tirar ${skill.name}`}
                onClick={() => change(skills.filter((_, i) => i !== index))}
              >
                <IconX size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <TechPicker
        label="Acrescentar habilidade"
        taken={skills.map((skill) => skill.name)}
        onAdd={(name) => change([...skills, { name, level: 'BASIC' }])}
      />
      {mutation.isError && <ErrorBox error={mutation.error} />}
      <div className={styles.footer}>
        <Button
          variant="primary"
          icon={<IconDeviceFloppy size={18} />}
          loading={mutation.isPending}
          disabled={!dirty}
          onClick={() => mutation.mutate()}
        >
          Salvar habilidades
        </Button>
        {dirty && <span className={styles.muted}>Há mudanças não salvas.</span>}
        {saved && <output className={styles.notice}>Salvo.</output>}
      </div>
    </section>
  )
}
