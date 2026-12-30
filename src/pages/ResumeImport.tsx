import { IconSparkles, IconX } from '@tabler/icons-react'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ApiError } from '../api/http'
import {
  RESUME_FILE_MAX,
  RESUME_TEXT_MAX,
  suggestFromResume,
  type ResumeSuggestion,
} from '../api/resume'
import { Button } from '../ui/Button'
import { ErrorBox } from '../ui/Feedback'
import { TextAreaField, TextField } from '../ui/Field'
import styles from './ProfilesPage.module.css'

const TOO_BIG = 'O arquivo passa do limite de 5 MB.'

function fileProblem(file: File): string | null {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    return 'Escolha um arquivo PDF, ou cole o texto.'
  }
  return file.size > RESUME_FILE_MAX ? TOO_BIG : null
}

/** Textos para cada recusa. Em 400, 413 e 422 o back explica o motivo em português. */
function refusals(error: unknown): Partial<Record<number, string>> {
  const detail = error instanceof ApiError ? error.serverMessage : null
  return {
    400: detail ?? 'Não deu para ler o currículo. Confira o arquivo ou cole o texto.',
    413: detail ?? TOO_BIG,
    422: detail ?? 'Não achamos texto neste arquivo. Cole o texto do currículo.',
    502: 'A IA não respondeu como devia. Tente de novo em instantes.',
  }
}

/**
 * Currículo (PDF ou texto) para a IA preencher o formulário do perfil. Nada é salvo aqui, e o
 * currículo sai da memória da tela assim que a sugestão chega.
 */
export function ResumeImport({
  onSuggestion,
}: {
  onSuggestion: (suggestion: ResumeSuggestion) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const chooseFile = (chosen: File | null) => {
    setFile(chosen)
    setProblem(chosen && fileProblem(chosen))
    if (!chosen && fileRef.current) fileRef.current.value = ''
  }

  const suggest = useMutation({
    mutationFn: () => suggestFromResume(file ?? text.trim()),
    onSuccess: (suggestion) => {
      chooseFile(null)
      setText('')
      onSuggestion(suggestion)
    },
  })

  return (
    <section className={styles.block} aria-labelledby="curriculo">
      <h2 id="curriculo" className={styles.blockTitle}>
        Preencher com o currículo
      </h2>
      <p className={styles.blockLead}>
        Opcional. O texto do currículo é lido por uma IA, que é um serviço externo. Antes do envio,
        o rumo tira os seus contatos (e-mail, telefone, links), mas o seu nome e endereço podem ir
        junto se estiverem no texto. O arquivo não é guardado.
      </p>
      <TextField
        ref={fileRef}
        label="Currículo em PDF"
        type="file"
        accept="application/pdf,.pdf"
        hint="Até 5 MB."
        error={problem}
        disabled={suggest.isPending}
        onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
      />
      {file ? (
        <div>
          <Button
            size="sm"
            variant="ghost"
            icon={<IconX size={16} />}
            disabled={suggest.isPending}
            onClick={() => chooseFile(null)}
          >
            Tirar o arquivo
          </Button>
        </div>
      ) : (
        <TextAreaField
          label="Ou cole o texto do currículo"
          value={text}
          maxLength={RESUME_TEXT_MAX}
          rows={4}
          disabled={suggest.isPending}
          onChange={(event) => setText(event.target.value)}
        />
      )}
      <div className={styles.aiRow}>
        <Button
          variant="ai"
          size="sm"
          icon={<IconSparkles size={16} />}
          loading={suggest.isPending}
          disabled={problem !== null || (!file && text.trim() === '')}
          onClick={() => suggest.mutate()}
        >
          Ler com IA
        </Button>
        <output className={styles.aiHint}>
          {suggest.isSuccess
            ? 'Pronto. Revise os campos aqui embaixo e salve para valer.'
            : 'Preenche filtros e tecnologias aqui embaixo; nada é salvo sem você.'}
        </output>
      </div>
      {suggest.isError && <ErrorBox error={suggest.error} overrides={refusals(suggest.error)} />}
    </section>
  )
}
