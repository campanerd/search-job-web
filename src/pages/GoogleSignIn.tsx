import { useEffect, useRef, useState } from 'react'
import { useUserContext } from '../state/userContext'
import styles from './AuthLayout.module.css'
import { describeAuthError, useAuthOptions } from './authHelpers'

/** O pouco que usamos do Google Identity Services. */
interface GoogleId {
  initialize: (config: {
    client_id: string
    callback: (response: { credential: string }) => void
  }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
let loading: Promise<GoogleId> | null = null

/** Carrega o script do Google uma vez só; se falhar, a próxima tela tenta de novo. */
function loadGoogle(): Promise<GoogleId> {
  if (window.google) {
    return Promise.resolve(window.google.accounts.id)
  }
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      script.remove()
      loading = null
      reject(new Error('Google Identity Services indisponível'))
    }
    script.src = SCRIPT_URL
    script.async = true
    script.addEventListener('load', () =>
      window.google ? resolve(window.google.accounts.id) : fail(),
    )
    script.addEventListener('error', fail)
    document.head.append(script)
  })
  return loading
}

interface GoogleSignInProps {
  /** Mensagem para a tela mostrar quando não dá para entrar (`null` ao tentar de novo). */
  onFailure: (message: string | null) => void
}

/** "Entrar com o Google", só quando o back tem isso ligado. */
export function GoogleSignIn({ onFailure }: GoogleSignInProps) {
  const { googleClientId } = useAuthOptions()
  return googleClientId ? <GoogleButton clientId={googleClientId} onFailure={onFailure} /> : null
}

function GoogleButton({ clientId, onFailure }: GoogleSignInProps & { clientId: string }) {
  const { signInWithGoogle } = useUserContext()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [unavailable, setUnavailable] = useState(false)

  const enter = async (credential: string) => {
    onFailure(null)
    try {
      await signInWithGoogle(credential)
    } catch (error) {
      onFailure(
        describeAuthError(error, {
          401: 'O Google não confirmou a sua conta. Tente de novo.',
          409: 'Já existe uma conta com esse e-mail. Entre com a sua senha.',
          503: 'Entrar com o Google está desligado no momento.',
        }),
      )
    }
  }
  // O Google guarda a função que recebe; a ref faz valer sempre a da última renderização.
  const enterRef = useRef(enter)
  useEffect(() => {
    enterRef.current = enter
  })

  useEffect(() => {
    let cancelled = false
    loadGoogle()
      .then((google) => {
        const parent = buttonRef.current
        if (cancelled || !parent) return
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => void enterRef.current(credential),
        })
        google.renderButton(parent, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          locale: 'pt-BR',
        })
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true)
      })
    return () => {
      cancelled = true
    }
  }, [clientId])

  return (
    <div className={styles.actions}>
      <span className={styles.lead}>
        {unavailable ? 'O botão do Google não carregou. Use o e-mail e a senha.' : 'ou'}
      </span>
      <div ref={buttonRef} />
    </div>
  )
}
