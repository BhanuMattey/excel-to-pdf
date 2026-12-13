import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { setPasswordAsker, type PasswordAnswer, type PasswordRequest } from '../../services/pdfPassword'

// Asks for the password of each protected PDF in an upload, for every tool.
// Mounted once in App; services/api.ts opens it when the conversion server
// says a file needs a password, and sends the upload again with the answer.
// Nothing is stored: the passwords go with that one request.
const PdfPasswordDialog = () => {
  const [request, setRequest] = useState<PasswordRequest | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const resolver = useRef<((answer: PasswordAnswer) => void) | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const firstInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setPasswordAsker((next) => new Promise<PasswordAnswer>((resolve) => {
      resolver.current?.(null)
      resolver.current = resolve
      returnFocus.current = document.activeElement as HTMLElement | null
      setValues({})
      setRequest(next)
    }))
    return () => setPasswordAsker(null)
  }, [])

  const close = useCallback((answer: PasswordAnswer) => {
    resolver.current?.(answer)
    resolver.current = null
    setRequest(null)
    setValues({})
    returnFocus.current?.focus?.()
  }, [])

  useEffect(() => {
    if (!request) return
    firstInput.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(null) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [request, close])

  if (!request) return null

  const files = request.files.length ? request.files : ['this PDF']
  const several = files.length > 1
  const ready = files.every((f) => values[f]?.length)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (ready) close(Object.fromEntries(files.map((f) => [f, values[f]])))
  }

  return (
    <div className="dash-dialog-backdrop">
      <form
        className="dash-dialog pdf-password"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-password-title"
        aria-describedby="pdf-password-desc"
        onSubmit={submit}
      >
        <h2 id="pdf-password-title">{several ? 'These PDFs are password-protected' : 'This PDF is password-protected'}</h2>
        <p id="pdf-password-desc">
          Enter the password you use to open {several ? 'each one' : 'it'}. It is used once, to unlock the file for
          this conversion, and is not saved. Banks usually send it with the statement or explain it in their app.
        </p>
        {request.wrong && (
          <p className="pdf-password-error" role="alert">
            That password did not open {several ? 'one of the files' : 'the file'}. Check it and try again.
          </p>
        )}
        {files.map((name, i) => (
          <div className="pdf-password-field" key={name}>
            <label className="field-label" htmlFor={`pdf-password-${i}`}>
              Password for {name}
            </label>
            <input
              id={`pdf-password-${i}`}
              ref={i === 0 ? firstInput : undefined}
              className="field-input"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={values[name] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
            />
          </div>
        ))}
        <div className="dash-actions">
          <button type="button" className="dash-action" onClick={() => close(null)}>Cancel</button>
          <button type="submit" className="btn btn-accent btn-small" disabled={!ready}>Unlock and convert</button>
        </div>
      </form>
    </div>
  )
}

export default PdfPasswordDialog
