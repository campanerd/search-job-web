import { IconUserPlus } from '@tabler/icons-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { PASSWORD_MAX, PASSWORD_MIN, register } from '../api/auth'
import { useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { TextField } from '../ui/Field'
import styles from './AuthLayout.module.css'
import { AuthLayout } from './AuthLayout'
import { GoogleSignIn } from './GoogleSignIn'
import { EMAIL_FORMAT, describeAuthError, useReturnPath } from './authHelpers'

const NAME_MAX = 100

interface Problems {
  name?: string
  email?: string
  password?: string
}

function validate(name: string, email: string, password: string): Problems {
  const problems: Problems = {}
  if (name === '') {
    problems.name = 'Escreva um nome.'
  } else if (name.length > NAME_MAX) {
    problems.name = `O nome pode ter até ${NAME_MAX} caracteres.`
  }
  if (!EMAIL_FORMAT.test(email)) {
    problems.email = 'Escreva um e-mail válido.'
  }
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    problems.password = `A senha precisa ter de ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres.`
  } else if (
    password.toLowerCase() === email.toLowerCase() ||
    password.toLowerCase() === name.toLowerCase()
  ) {
    problems.password = 'A senha não pode ser igual ao e-mail ou ao nome.'
  }
  return problems
}

/** Criar conta com nome, e-mail e senha. Ao terminar, já entra. */
export function RegisterPage() {
  const { state, signIn } = useUserContext()
  const returnPath = useReturnPath()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [problems, setProblems] = useState<Problems>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (state.status === 'ready') {
    return <Navigate to={returnPath} replace />
  }
  if (state.status === 'loading') {
    return <output className="visually-hidden">Abrindo…</output>
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const found = validate(cleanName, cleanEmail, password)
    setProblems(found)
    setFailure(null)
    if (Object.keys(found).length > 0) {
      return
    }
    setPending(true)
    let created = false
    try {
      await register(cleanName, cleanEmail, password)
      created = true
      await signIn(cleanEmail, password)
    } catch (error) {
      setFailure(
        created
          ? 'Sua conta foi criada, mas não deu para entrar agora. Tente pela tela de entrada.'
          : describeAuthError(error, {
              409: 'Já existe uma conta com esse e-mail ou esse nome. Entre, ou escolha outro.',
              400: 'Algum dado não está certo. Confira o nome, o e-mail e a senha.',
            }),
      )
      setPending(false)
    }
  }

  return (
    <AuthLayout
      title="Criar conta"
      lead="Escolha um e-mail e uma senha para entrar no rumo."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" state={{ from: returnPath }}>
            Entrar
          </Link>
        </>
      }
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        {failure && (
          <p className={styles.formError} role="alert">
            {failure}
          </p>
        )}
        <TextField
          label="Como você quer ser chamado?"
          autoComplete="name"
          // Abre já com o cursor no primeiro campo: é a única coisa a fazer nesta tela.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          value={name}
          error={problems.name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          error={problems.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label="Senha"
          type="password"
          autoComplete="new-password"
          hint={`De ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres. Uma frase longa vale mais que símbolos.`}
          value={password}
          error={problems.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className={styles.actions}>
          <Button
            type="submit"
            variant="primary"
            loading={pending}
            icon={<IconUserPlus size={18} />}
          >
            Criar conta
          </Button>
        </div>
      </form>
      <GoogleSignIn onFailure={setFailure} />
    </AuthLayout>
  )
}
