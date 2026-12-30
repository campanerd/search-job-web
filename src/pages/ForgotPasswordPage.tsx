import { IconMail } from '@tabler/icons-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { forgotPassword } from '../api/auth'
import { Button } from '../ui/Button'
import { TextField } from '../ui/Field'
import styles from './AuthLayout.module.css'
import { AuthLayout } from './AuthLayout'
import { EMAIL_FORMAT, describeAuthError } from './authHelpers'

/** Esqueci minha senha: pede o e-mail. A resposta é a mesma, exista a conta ou não. */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const cleanEmail = email.trim()
    const valid = EMAIL_FORMAT.test(cleanEmail)
    setProblem(valid ? null : 'Escreva um e-mail válido.')
    setFailure(null)
    if (!valid) {
      return
    }
    setPending(true)
    try {
      await forgotPassword(cleanEmail)
      setSent(true)
    } catch (error) {
      setFailure(
        describeAuthError(error, {
          400: 'Escreva um e-mail válido.',
          503: 'A troca de senha por e-mail está desligada no momento.',
        }),
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout
      title="Esqueci minha senha"
      lead="Escreva o e-mail da sua conta para receber um link e criar outra senha."
      footer={
        <>
          Lembrou a senha? <Link to="/entrar">Entrar</Link>
        </>
      }
    >
      {sent ? (
        <output className={styles.formNotice}>
          Se este e-mail tiver uma conta, enviamos um link para criar uma nova senha. Ele pode levar
          alguns minutos; olhe também a caixa de spam.
        </output>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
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
            error={problem}
            onChange={(event) => setEmail(event.target.value)}
          />
          <div className={styles.actions}>
            <Button type="submit" variant="primary" loading={pending} icon={<IconMail size={18} />}>
              Enviar o link
            </Button>
          </div>
        </form>
      )}
    </AuthLayout>
  )
}
