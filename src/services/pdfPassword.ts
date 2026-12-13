// Asking for the password of a protected PDF, from anywhere a conversion runs.
// The conversion server answers an upload of a locked PDF with "password
// required" (or "password incorrect") and the file names; services/api.ts then
// calls askForPasswords, which <PdfPasswordDialog> answers, and sends the
// upload again with the passwords. Passwords live only for that request.

export interface PasswordRequest {
  /** Names of the files that need a password. */
  files: string[]
  /** True when a password already given for one of them did not open it. */
  wrong: boolean
}

/** filename -> password, or null when the person cancels. */
export type PasswordAnswer = Record<string, string> | null

type Asker = (request: PasswordRequest) => Promise<PasswordAnswer>

let asker: Asker | null = null

/** Registered by <PdfPasswordDialog>; null when it unmounts. */
export const setPasswordAsker = (fn: Asker | null) => {
  asker = fn
}

export const askForPasswords = (request: PasswordRequest): Promise<PasswordAnswer> =>
  asker ? asker(request) : Promise.resolve(null)

export const canAskForPasswords = () => asker !== null
