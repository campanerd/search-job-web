import { IconKey } from '@tabler/icons-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { PASSWORD_MAX, PASSWORD_MIN, resetPassword } from '../api/auth'
import { useUserContext } from '../state/userContext'
import { Button } from '../ui/Button'
import { TextField } from '../ui/Field'
import styles from './AuthLayout.module.css'
import { AuthLayout } from './AuthLayout'
import { describeAuthError } from './authHelpers'

const tokenFrom = (hash: string) => new URLSearchParams(hash.replace(/^#/, '')).get('token')

/**
 * Nova senha, aberta pelo link do e-mail (`/nova-senha#token=...`). O token vale como uma senha:
 * sai da barra de endereço (e do histórico) assim que a tela abre e fica só na memória dela.
 */
export function ResetPasswordPage() {
  const { state, signOut } = useUserContext()
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  const fresh = tokenFrom(hash)
  const [token, setToken] = useState(fresh)
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  // Outro link aberto na mesma aba só muda o fragmento: vale o token novo.
  if (fresh && fresh !== token) {
    setToken(fresh)
  }

  useEffect(() => {
    if (hash !== '') void navigate(pathname, { replace: true })
  }, [hash, pathname, navigate])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!token) return
    const valid = password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX
    setProblem(
      valid ? null : `A senha precisa ter de ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres.`,
    )
    setFailure(null)
    if (!valid) {
      return
    }
    setPending(true)
    try {
      await resetPassword(token, password)
    } catch (error) {
      setFailure(
        describeAuthError(error, {
          400: 'O link já foi usado ou venceu, ou a senha não foi aceita. Tente outra senha ou peça um link novo.',
        }),
      )
      setPending(false)
      return
    }
    // O back encerrou todas as sessões da conta; se havia alguém logado aqui, sai também.
    if (state.status === 'ready') {
      await signOut().catch(() => {})
    }
    await navigate('/entrar', {
      replace: true,
      state: { notice: 'Senha trocada. Entre com a senha nova.' },
    })
  }

  return (
    <AuthLayout
      title="Nova senha"
      lead="Escolha a senha que você vai usar daqui em diante."
      footer={<Link to="/esqueci-senha">Pedir um link novo</Link>}
    >
      {token ? (
        <form className={styles.form} onSubmit={submit} noValidate>
          {failure && (
            <p className={styles.formError} role="alert">
              {failure}
            </p>
          )}
          <TextField
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            // Abre já com o cursor no primeiro campo: é a única coisa a fazer nesta tela.
            // oxlint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            hint={`De ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres. Uma frase longa vale mais que símbolos.`}
            value={password}
            error={problem}
            onChange={(event) => setPassword(event.target.value)}
          />
          <div className={styles.actions}>
            <Button type="submit" variant="primary" loading={pending} icon={<IconKey size={18} />}>
              Trocar a senha
            </Button>
          </div>
        </form>
      ) : (
        <p className={styles.formError} role="alert">
          Este link está incompleto. Abra o link do e-mail de novo ou peça outro.
        </p>
      )}
    </AuthLayout>
  )
}
