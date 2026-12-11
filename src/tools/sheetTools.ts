// Spreadsheet tools that run in the browser with SheetJS: CSV to Excel and
// merging workbooks. Pure functions over text and bytes, testable under Node.
import * as XLSX from 'xlsx'
import { ToolInputError } from './pdfTools'

export type Cell = string | number | boolean | null

const DELIMITERS = [',', ';', '\t', '|'] as const
export type Delimiter = (typeof DELIMITERS)[number]

/** Picks the separator that splits the first lines most consistently. */
export function detectDelimiter(text: string): Delimiter {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 10)
  let best: Delimiter = ','
  let bestScore = -1
  for (const d of DELIMITERS) {
    const counts = lines.map((l) => splitLine(l, d).length)
    if (!counts.length || counts[0] < 2) continue
    const consistent = counts.filter((c) => c === counts[0]).length
    const score = consistent * 100 + counts[0]
    if (score > bestScore) { bestScore = score; best = d }
  }
  return best
}

// Splits one physical line, honouring quotes; only used for detection.
function splitLine(line: string, d: string): string[] {
  return parseCsv(line, d as Delimiter)[0] ?? []
}

/** RFC 4180 parser: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCsv(input: string, delimiter: Delimiter = detectDelimiter(input)): string[][] {
  const text = input.replace(/^﻿/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
      continue
    }
    if (c === '"' && field === '') { quoted = true; continue }
    if (c === delimiter) { row.push(field); field = ''; continue }
    if (c === '\r') continue
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue }
    field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows
}

const PLAIN_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/
const GROUPED_NUMBER = /^-?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/

/**
 * Turns a CSV field into a cell. Numbers become numeric cells so SUM works;
 * anything that would lose information stays text: leading zeros (PIN codes,
 * phone numbers), more than 15 digits (account and card numbers), dates.
 */
export function toCell(raw: string): Cell {
  const s = raw.trim()
  if (s === '') return null
  const digits = s.replace(/[^\d]/g, '').length
  if (digits > 15) return raw
  if (PLAIN_NUMBER.test(s)) return Number(s)
  if (GROUPED_NUMBER.test(s)) return Number(s.replace(/,/g, ''))
  if (/^(true|false)$/i.test(s)) return s.toLowerCase() === 'true'
  return raw
}

/** Excel sheet names: at most 31 characters, none of []:*?/\, unique in the book. */
export function sheetName(base: string, taken: Set<string>): string {
  const clean = base.replace(/\.[^.]+$/, '').replace(/[[\]:*?/\\]/g, ' ').trim() || 'Sheet'
  let name = clean.slice(0, 31)
  for (let n = 2; taken.has(name.toLowerCase()); n++) {
    const suffix = ` (${n})`
    name = clean.slice(0, 31 - suffix.length) + suffix
  }
  taken.add(name.toLowerCase())
  return name
}

function sheetFromRows(rows: Cell[][]): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet(rows)
  const widths = rows.reduce<number[]>((acc, r) => {
    r.forEach((v, i) => { acc[i] = Math.max(acc[i] ?? 0, Math.min(60, String(v ?? '').length)) })
    return acc
  }, [])
  ws['!cols'] = widths.map((w) => ({ wch: Math.max(8, w + 2) }))
  return ws
}

const writeXlsx = (wb: XLSX.WorkBook): Uint8Array =>
  new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true }))

/** One workbook holding a sheet for each CSV, in the order given. */
export function csvsToWorkbook(files: { name: string; text: string }[]): Uint8Array {
  if (!files.length) throw new ToolInputError('Add at least one CSV file.')
  const wb = XLSX.utils.book_new()
  const taken = new Set<string>()
  for (const f of files) {
    const rows = parseCsv(f.text).map((r) => r.map(toCell))
    if (!rows.length) throw new ToolInputError(`${f.name} is empty.`)
    XLSX.utils.book_append_sheet(wb, sheetFromRows(rows), sheetName(f.name, taken))
  }
  return writeXlsx(wb)
}

export type MergeMode = 'sheets' | 'stack'

function readBook(name: string, data: Uint8Array | ArrayBuffer): XLSX.WorkBook {
  try {
    return XLSX.read(data, { type: 'array', cellDates: true })
  } catch {
    throw new ToolInputError(`${name} could not be read as a spreadsheet.`)
  }
}

/**
 * "sheets": every sheet of every file, named after its file when there is
 * more than one. "stack": the first sheet of each file, rows one under the
 * other; with sharedHeader the first row of every file after the first is
 * dropped, and a first "Source file" column records where each row came from.
 */
export function mergeWorkbooks(
  inputs: { name: string; data: Uint8Array | ArrayBuffer }[],
  mode: MergeMode,
  sharedHeader = true,
): Uint8Array {
  if (inputs.length < 2) throw new ToolInputError('Add at least two workbooks to merge.')
  const out = XLSX.utils.book_new()
  const taken = new Set<string>()

  if (mode === 'sheets') {
    for (const input of inputs) {
      const wb = readBook(input.name, input.data)
      const file = input.name.replace(/\.[^.]+$/, '')
      for (const sn of wb.SheetNames) {
        const label = wb.SheetNames.length > 1 ? `${file} - ${sn}` : file
        XLSX.utils.book_append_sheet(out, wb.Sheets[sn], sheetName(label, taken))
      }
    }
    return writeXlsx(out)
  }

  const rows: Cell[][] = []
  inputs.forEach((input, i) => {
    const wb = readBook(input.name, input.data)
    const ws = wb.Sheets[wb.SheetNames[0]]
    if (!ws) return
    const data = XLSX.utils.sheet_to_json<Cell[]>(ws, { header: 1, blankrows: false, defval: null, raw: true })
    if (!data.length) return
    if (sharedHeader) {
      const [head, ...body] = data
      if (i === 0) rows.push(['Source file', ...head])
      for (const r of body) rows.push([input.name, ...r])
    } else {
      for (const r of data) rows.push(r)
    }
  })
  if (!rows.length) throw new ToolInputError('The first sheets of these files are empty.')
  XLSX.utils.book_append_sheet(out, sheetFromRows(rows), 'Merged')
  return writeXlsx(out)
}

/** First sheet of a workbook as CSV text (for PDF to CSV). */
export function workbookToCsv(data: Uint8Array | ArrayBuffer): string {
  const wb = XLSX.read(data, { type: 'array' })
  const ws = wb.Sheets[wb.SheetNames[0]]
  return ws ? XLSX.utils.sheet_to_csv(ws, { blankrows: false }) : ''
}
