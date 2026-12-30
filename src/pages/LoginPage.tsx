import { IconLogin2 } from '@tabler/icons-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { TextField } from '../ui/Field'
import styles from './AuthLayout.module.css'
import { AuthLayout } from './AuthLayout'
import { GoogleSignIn } from './GoogleSignIn'
import { describeAuthError, useAuthOptions, useReturnPath } from './authHelpers'

/** Entrada do app: e-mail e senha. */
export function LoginPage() {
  const { state, signIn } = useUserContext()
  const returnPath = useReturnPath()
  const { passwordReset } = useAuthOptions()
  // Aviso de quem acabou de trocar a senha.
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [validation, setValidation] = useState<{ email?: string; password?: string }>({})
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
    const errors: { email?: string; password?: string } = {}
    if (email.trim() === '') errors.email = 'Escreva o seu e-mail.'
    if (password === '') errors.password = 'Escreva a sua senha.'
    setValidation(errors)
    setFailure(null)
    if (errors.email || errors.password) {
      return
    }
    setPending(true)
    try {
      await signIn(email.trim(), password)
    } catch (error) {
      setFailure(describeAuthError(error, { 401: 'E-mail ou senha incorretos.' }))
      setPending(false)
    }
  }

  return (
    <AuthLayout
      title="Entrar"
      lead="Entre com o seu e-mail e a sua senha para ver as suas vagas."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" state={{ from: returnPath }}>
            Criar conta
          </Link>
        </>
      }
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        {notice && !failure && <output className={styles.formNotice}>{notice}</output>}
        {failure && (
          <p className={styles.formError} role="alert">
            {failure}
          </p>
        )}
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          // Abre já com o cursor no primeiro campo: é a única coisa a fazer nesta tela.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          value={email}
          error={validation.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          error={validation.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className={styles.actions}>
          <Button type="submit" variant="primary" loading={pending} icon={<IconLogin2 size={18} />}>
            Entrar
          </Button>
          {passwordReset && <Link to="/esqueci-senha">Esqueci minha senha</Link>}
        </div>
      </form>
      <GoogleSignIn onFailure={setFailure} />
    </AuthLayout>
  )
}
