import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react'
import styles from './Field.module.css'

interface FieldShellProps {
  id: string
  label: string
  hint?: ReactNode
  error?: string | null
  className?: string
  children: ReactNode
}

/** Rótulo em cima, campo e, embaixo, a dica ou o erro. */
function FieldShell({ id, label, hint, error, className, children }: FieldShellProps) {
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className={styles.error}>
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className={styles.hint}>
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  ref?: Ref<HTMLInputElement>
  label: string
  hint?: ReactNode
  error?: string | null
  fieldClassName?: string
}

export function TextField({ label, hint, error, fieldClassName, ...rest }: TextFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={fieldClassName}>
      <input
        id={id}
        className={styles.control}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        {...rest}
      />
    </FieldShell>
  )
}

export interface TextAreaFieldProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id'
> {
  label: string
  hint?: ReactNode
  error?: string | null
  fieldClassName?: string
}

export function TextAreaField({ label, hint, error, fieldClassName, ...rest }: TextAreaFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={fieldClassName}>
      <textarea
        id={id}
        className={`${styles.control} ${styles.textarea}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        {...rest}
      />
    </FieldShell>
  )
}

export interface SelectFieldProps<V extends string> {
  label: string
  value: V | null
  options: [V, string][]
  onChange: (value: V | null) => void
  /** Texto da opção vazia; sem ele, a lista não tem opção vazia. */
  emptyLabel?: string
  hint?: ReactNode
  fieldClassName?: string
  disabled?: boolean
}

export function SelectField<V extends string>({
  label,
  value,
  options,
  onChange,
  emptyLabel,
  hint,
  fieldClassName,
  disabled,
}: SelectFieldProps<V>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} className={fieldClassName}>
      <select
        id={id}
        className={`${styles.control} ${styles.select}`}
        value={value ?? ''}
        disabled={disabled}
        aria-describedby={hint ? `${id}-msg` : undefined}
        onChange={(event) => onChange(event.target.value === '' ? null : (event.target.value as V))}
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}
