import { IconPlus } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { searchTechnologies, technologiesKey } from '../api/me'
import { Button } from './Button'
import styles from './TechPicker.module.css'

const NAME_MAX = 100

/** O valor só muda depois de `delay` ms sem mudança (evita uma consulta por tecla). */
function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export interface TechPickerProps {
  label: string
  /** Nomes já escolhidos (não aparecem nas sugestões e não entram de novo). */
  taken: string[]
  onAdd: (name: string) => void
}

/**
 * Campo para acrescentar uma tecnologia: sugere as que o rumo já conhece enquanto se digita,
 * mas aceita qualquer nome (o back cria a tecnologia nova).
 */
export function TechPicker({ label, taken, onAdd }: TechPickerProps) {
  const id = useId()
  const listId = useId()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const query = useDebounced(text.trim(), 250)
  const suggestions = useQuery({
    queryKey: technologiesKey(query),
    queryFn: ({ signal }) => searchTechnologies(query, signal),
    enabled: query.length >= 1,
    staleTime: 5 * 60_000,
  })

  const takenLower = new Set(taken.map((name) => name.toLocaleLowerCase('pt-BR')))
  const options = (suggestions.data ?? []).filter(
    (technology) => !takenLower.has(technology.name.toLocaleLowerCase('pt-BR')),
  )

  const add = () => {
    const name = text.trim()
    if (name === '') {
      setError('Escreva o nome da tecnologia.')
      return
    }
    if (name.length > NAME_MAX) {
      setError(`O nome pode ter até ${NAME_MAX} caracteres.`)
      return
    }
    if (takenLower.has(name.toLocaleLowerCase('pt-BR'))) {
      setError(`${name} já está na lista.`)
      return
    }
    // Usa a grafia que o rumo já conhece, se houver ("java" vira "Java").
    const known = (suggestions.data ?? []).find(
      (technology) =>
        technology.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'),
    )
    onAdd(known?.name ?? name)
    setText('')
    setError(null)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      add()
    }
  }

  return (
    <div className={styles.picker}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.row}>
        <input
          id={id}
          className={styles.input}
          list={listId}
          value={text}
          placeholder="Ex.: Java, Spring, Docker"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            setText(event.target.value)
            setError(null)
          }}
          onKeyDown={onKeyDown}
        />
        <datalist id={listId}>
          {options.map((technology) => (
            <option key={technology.id} value={technology.name}>
              {technology.name}
            </option>
          ))}
        </datalist>
        <Button size="sm" icon={<IconPlus size={16} />} onClick={add}>
          Adicionar
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
