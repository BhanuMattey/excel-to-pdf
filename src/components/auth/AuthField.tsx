import { useId, useState, type ComponentType, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'

interface AuthFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'email' | 'password'
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  error?: string
  hint?: string
  placeholder?: string
  autoComplete?: string
  /** Shown at the end of the label row, such as a "Forgot password?" link. */
  labelAside?: ReactNode
  autoFocus?: boolean
}

// One labelled field for the sign-in screens: persistent label, optional icon, explicit error text
// tied to the input with aria-describedby, and a show/hide button for passwords.
const AuthField = ({
  label, value, onChange, type = 'text', icon: Icon, error, hint, placeholder, autoComplete, labelAside, autoFocus,
}: AuthFieldProps) => {
  const id = useId()
  const [reveal, setReveal] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined

  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id} className="text-sm font-medium text-foreground">{label}</FieldLabel>
        {labelAside}
      </div>
      <InputGroup>
        {Icon && (
          <InputGroupAddon>
            <Icon className="size-4 text-gray-500" aria-hidden />
          </InputGroupAddon>
        )}
        <InputGroupInput
          id={id}
          type={isPassword && reveal ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="text-base"
        />
        {isPassword && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              onClick={() => setReveal((r) => !r)}
              aria-label={reveal ? 'Hide password' : 'Show password'}
              aria-pressed={reveal}
            >
              {reveal ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      {hint && !error && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

export default AuthField
