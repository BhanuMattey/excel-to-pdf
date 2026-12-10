// Routes of the bank statement pages. Kept apart from their copy so App.tsx
// can register the routes without pulling the text into the main bundle.
export const BANK_HUB = '/bank-statement-to-excel'

export const bankStatementPaths = [
  BANK_HUB,
  '/hdfc-bank-statement-to-excel',
  '/sbi-bank-statement-to-excel',
  '/icici-bank-statement-to-excel',
  '/axis-bank-statement-to-excel',
  '/kotak-bank-statement-to-excel',
]
