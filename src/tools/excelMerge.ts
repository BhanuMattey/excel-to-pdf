// Merge Excel Files: runs in the browser, testable under Node. ExcelJS reads and
// writes the formatting (fonts, fills, borders, number formats, alignment,
// column widths, row heights, merged cells, tables). SheetJS reads only values,
// so it is used just for .xls and as a fallback when ExcelJS cannot open a file.
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import * as XLSX from 'xlsx'
import { ToolInputError } from './pdfTools'
import { parseCsv, toCell } from './sheetTools'

export type MergeMode = 'sheets' | 'stack'

type Input = { name: string; data: Uint8Array | ArrayBuffer }
type Book = ExcelJS.Workbook
type Sheet = ExcelJS.Worksheet

// Parts of ExcelJS that its type definitions leave out.
type SheetModel = {
  merges: string[]
  mergeCells?: string[]
  media: { type: string; imageId: number | string; range?: ImageRange }[]
  tables: TableModel[]
  dataValidations: Record<string, { formulae?: unknown[] }>
  [key: string]: unknown
}
type TableModel = {
  name: string
  displayName?: string
  tableRef: string
  autoFilterRef?: string
  headerRow?: boolean
  totalsRow?: boolean
  columns: { name: string; [key: string]: unknown }[]
  [key: string]: unknown
}
type AnchorModel = { nativeCol: number; nativeColOff: number; nativeRow: number; nativeRowOff: number }
type ImageRange = { tl?: AnchorModel; br?: AnchorModel; ext?: { width: number; height: number }; editAs?: string }
type ModelSheet = Sheet & { tables: Record<string, { model: TableModel }> }
const modelOf = (ws: Sheet) => (ws as unknown as { model: SheetModel }).model
const setModel = (ws: Sheet, model: SheetModel) => {
  ;(ws as unknown as { model: SheetModel }).model = model
}
type ThemedBook = Book & { _themes?: Record<string, string> }

const baseName = (file: string) => file.replace(/\.[^.]+$/, '')

// ExcelJS takes a width of exactly 9 for its default and leaves it out, so Excel
// shows 8.43 instead. A hair over 9 is written and looks the same.
const keepWidth = (width: number) => (width === 9 ? 9.0001 : width)

// ---------------------------------------------------------------------------
// Reading

function bytesOf(data: Uint8Array | ArrayBuffer): Uint8Array {
  return data instanceof Uint8Array ? data : new Uint8Array(data)
}

const isZip = (b: Uint8Array) => b.length > 3 && b[0] === 0x50 && b[1] === 0x4b

async function readBook(input: Input): Promise<Book> {
  const bytes = bytesOf(input.data)
  if (/\.csv$/i.test(input.name)) return csvBook(input.name, bytes)
  const wb = isZip(bytes) ? await readXlsx(bytes) : null
  if (wb) return wb
  try {
    return sheetJsBook(XLSX.read(bytes, { type: 'array', cellNF: true }))
  } catch {
    throw new ToolInputError(`${input.name} could not be read as a spreadsheet.`)
  }
}

/**
 * Loads an .xlsx with ExcelJS, working around what it gets wrong. Files written
 * by other tools can trip it up, so a failed load is retried after repairing
 * the package; null means SheetJS has to take over (values, no formatting).
 */
async function readXlsx(bytes: Uint8Array): Promise<Book | null> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(bytes)
  } catch {
    return null
  }
  const sizes = await markFontSizes(zip)
  let data = sizes.length ? await zip.generateAsync({ type: 'uint8array' }) : bytes
  for (const repair of [null, fixDrawings, dropDrawings]) {
    try {
      if (repair) {
        if (!(await repair(zip))) continue
        data = await zip.generateAsync({ type: 'uint8array' })
      }
      const wb = new ExcelJS.Workbook()
      await wb.xlsx.load(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer)
      if (!wb.worksheets.length) return null
      if (sizes.length) restoreFontSizes(wb, sizes)
      return wb
    } catch {
      // try the next repair
    }
  }
  return null
}

/** Rewrites each matching part of the package; true when any changed. */
async function rewriteParts(zip: JSZip, path: RegExp, edit: (xml: string) => string): Promise<boolean> {
  let changed = false
  for (const name of Object.keys(zip.files)) {
    const entry = zip.file(name)
    if (!entry || !path.test(name)) continue
    const xml = await entry.async('string')
    const next = edit(xml)
    if (next !== xml) {
      zip.file(name, next)
      changed = true
    }
  }
  return changed
}

// ExcelJS reads font sizes as whole numbers, so 10.5 comes back as 10. Each
// fractional size is swapped for a marker number before loading and put back after.
const SIZE_MARK = 100000

async function markFontSizes(zip: JSZip): Promise<number[]> {
  const sizes: number[] = []
  await rewriteParts(zip, /^xl\/(styles|sharedStrings)\.xml$/i, (xml) =>
    xml.replace(/(<(?:\w+:)?sz\s+val=")(\d*\.\d+)(")/g, (_, open: string, size: string, close: string) => {
      sizes.push(Number(size))
      return `${open}${SIZE_MARK + sizes.length - 1}${close}`
    }),
  )
  return sizes
}

function restoreFontSizes(wb: Book, sizes: number[]): void {
  const seen = new Set<object>()
  const fix = (font: Partial<ExcelJS.Font> | undefined) => {
    if (!font || seen.has(font)) return
    seen.add(font)
    const mark = (font.size ?? 0) - SIZE_MARK
    if (mark >= 0 && mark < sizes.length) font.size = sizes[mark]
  }
  for (const ws of wb.worksheets) {
    ws.columns?.forEach((col) => fix(col.font))
    ws.eachRow({ includeEmpty: true }, (row) => {
      fix(row.font)
      row.eachCell({ includeEmpty: true }, (cell) => {
        fix(cell.style?.font)
        const value = cell.value as ExcelJS.CellRichTextValue | null
        if (value && typeof value === 'object' && 'richText' in value) value.richText.forEach((run) => fix(run.font))
      })
    })
    for (const cf of (ws as unknown as { conditionalFormattings?: { rules: { style?: Partial<ExcelJS.Style> }[] }[] }).conditionalFormattings ?? []) {
      cf.rules.forEach((rule) => fix(rule.style?.font))
    }
  }
}

const DRAWING_NS = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing'

/**
 * Some writers put the drawing XML in the default namespace instead of the
 * usual xdr: prefix, and ExcelJS matches on the prefix, so the whole load fails.
 * Only done when the default namespace is declared once: every unprefixed
 * element is then a drawing element.
 */
const fixDrawings = (zip: JSZip) =>
  rewriteParts(zip, /^xl\/drawings\/[^/]+\.xml$/i, (xml) =>
    /<xdr:wsDr\b/.test(xml) || xml.split(`xmlns="${DRAWING_NS}"`).length !== 2
      ? xml
      : xml.replace(`xmlns="${DRAWING_NS}"`, `xmlns:xdr="${DRAWING_NS}"`).replace(/<(\/?)([A-Za-z][\w.-]*)(?=[\s/>])/g, '<$1xdr:$2'),
  )

/** Last resort: lose the pictures and shapes so the cells and their formatting can still be read. */
const dropDrawings = (zip: JSZip) =>
  rewriteParts(zip, /^xl\/worksheets\/[^/]+\.xml$/i, (xml) => xml.replace(/<(?:\w+:)?(?:drawing|legacyDrawing)\b[^>]*\/>/g, ''))

function csvBook(name: string, bytes: Uint8Array): Book {
  const rows = parseCsv(new TextDecoder().decode(bytes)).map((r) => r.map(toCell))
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(cleanSheetName(baseName(name)))
  rows.forEach((r) => ws.addRow(r))
  ws.columns.forEach((col, i) => {
    const longest = rows.reduce((n, r) => Math.max(n, String(r[i] ?? '').length), 0)
    col.width = Math.min(60, Math.max(8, longest + 2))
  })
  return wb
}

/** Values, number formats, formulas, merges, widths and heights from a SheetJS book (.xls). */
function sheetJsBook(src: XLSX.WorkBook): Book {
  const wb = new ExcelJS.Workbook()
  for (const sn of src.SheetNames) {
    const s = src.Sheets[sn]
    const ws = wb.addWorksheet(cleanSheetName(sn))
    if (!s?.['!ref']) continue
    const range = XLSX.utils.decode_range(s['!ref'])
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = s[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined
        if (!cell || (cell.v == null && !cell.f)) continue
        const target = ws.getCell(r + 1, c + 1)
        if (cell.t === 'e') target.value = { error: (cell.w ?? '#N/A') as ExcelJS.CellErrorValue['error'] }
        else if (cell.f) target.value = { formula: cell.f, result: cell.v as number | string | boolean | Date }
        else target.value = cell.v as ExcelJS.CellValue
        if (typeof cell.z === 'string' && cell.z !== 'General') target.numFmt = cell.z
      }
    }
    s['!cols']?.forEach((col, i) => {
      if (!col) return
      const width = col.wch ?? (col.wpx ? col.wpx / 7 : undefined)
      if (width) ws.getColumn(i + 1).width = keepWidth(width)
      if (col.hidden) ws.getColumn(i + 1).hidden = true
    })
    // Widths the reader could not get: fit the column to its longest text, so dates do not show as ###.
    for (let c = range.s.c; c <= range.e.c; c++) {
      const col = ws.getColumn(c + 1)
      if (col.width) continue
      let longest = 0
      for (let r = range.s.r; r <= range.e.r; r++) {
        const cell = s[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined
        if (cell) longest = Math.max(longest, String(cell.w ?? cell.v ?? '').length)
      }
      if (longest) col.width = keepWidth(Math.min(60, Math.max(9, longest + 2)))
    }
    s['!rows']?.forEach((row, i) => {
      if (row?.hpt) ws.getRow(i + 1).height = row.hpt
      if (row?.hidden) ws.getRow(i + 1).hidden = true
    })
    for (const m of s['!merges'] ?? []) {
      try {
        ws.mergeCellsWithoutStyle(m.s.r + 1, m.s.c + 1, m.e.r + 1, m.e.c + 1)
      } catch {
        // overlapping merge in a damaged file: keep the cells unmerged
      }
    }
  }
  return wb
}

// ---------------------------------------------------------------------------
// Names

/** Excel sheet names: 1 to 31 characters, none of []:*?/\, not starting or ending with '. */
function cleanSheetName(name: string): string {
  return name.replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || 'Sheet'
}

/** The original name when it is free; otherwise "Name (file)", then numbered. */
function uniqueSheetName(original: string, file: string, taken: Set<string>): string {
  const take = (n: string) => (taken.has(n.toLowerCase()) ? null : (taken.add(n.toLowerCase()), n))
  const base = cleanSheetName(original)
  const plain = take(base)
  if (plain) return plain
  const tag = ` (${cleanSheetName(baseName(file)).slice(0, 20)})`
  const tagged = take(base.slice(0, 31 - tag.length) + tag)
  if (tagged) return tagged
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`
    const numbered = take(base.slice(0, 31 - suffix.length) + suffix)
    if (numbered) return numbered
  }
}

function uniqueName(name: string, taken: Set<string>): string {
  let out = name
  for (let n = 2; taken.has(out.toLowerCase()); n++) out = `${name}_${n}`
  taken.add(out.toLowerCase())
  return out
}

// ---------------------------------------------------------------------------
// Formulas

const colNumber = (letters: string) => [...letters.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0)
const colLetters = (n: number): string => (n > 26 ? colLetters(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26))

const quoteSheet = (name: string) =>
  /^[A-Za-z_][A-Za-z0-9_.]*$/.test(name) && !/^[A-Za-z]{1,3}\d+$/.test(name) && !/^R\d*C\d*$/i.test(name)
    ? name
    : `'${name.replace(/'/g, "''")}'`

type Rewriter = {
  /** Moves one cell reference; null when it cannot be kept. Absent: references stay as they are. */
  cell?: (col: number, row: number) => [number, number] | null
  /** Whether a range over these columns can move as one block (with cell). */
  span?: (fromCol: number, toCol: number) => boolean
  /** New name for a sheet named in the formula; null when the formula cannot be kept. */
  sheet: (name: string) => string | null
  /** New name for a table in a structured reference ('' for [@Column]); null when it cannot be kept. */
  table: (name: string) => string | null
  /** Whether a defined name used in the formula exists in the merged workbook. */
  name: (name: string) => boolean
}

const CELL = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})/
const IDENT = /^[\p{L}_\\][\p{L}\p{N}_.\\]*/u
const NUMBER = /^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/i
const ERROR = /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|GETTING_DATA|SPILL!|CALC!)/i
const identChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}_.]/u.test(ch)

/**
 * Rewrites the references in an A1-style formula. Returns null when the
 * formula refers to something the merged workbook will not have, so the
 * caller keeps the cell's last calculated value instead.
 */
export function rewriteFormula(f: string, rw: Rewriter): string | null {
  let out = ''
  let i = 0
  const moveCell = (abs1: string, col: string, abs2: string, row: string): string | null => {
    if (!rw.cell) return abs1 + col + abs2 + row
    const moved = rw.cell(colNumber(col), Number(row))
    return moved ? abs1 + colLetters(moved[0]) + abs2 + moved[1] : null
  }
  const bracket = (from: number): number => {
    let depth = 0
    for (let j = from; j < f.length; j++) {
      if (f[j] === "'") j++
      else if (f[j] === '[') depth++
      else if (f[j] === ']' && --depth === 0) return j + 1
    }
    return f.length
  }
  while (i < f.length) {
    const ch = f[i]
    const rest = f.slice(i)
    if (ch === '"') {
      let j = i + 1
      while (j < f.length && !(f[j] === '"' && f[j + 1] !== '"')) j += f[j] === '"' ? 2 : 1
      out += f.slice(i, j + 1)
      i = j + 1
      continue
    }
    if (ch === "'") {
      let j = i + 1
      while (j < f.length && !(f[j] === "'" && f[j + 1] !== "'")) j += f[j] === "'" ? 2 : 1
      if (f[j + 1] !== '!') return null
      const next = rw.sheet(f.slice(i + 1, j).replace(/''/g, "'"))
      if (next == null) return null
      out += quoteSheet(next) + '!'
      i = j + 2
      continue
    }
    if (ch === '[') {
      if (/^\[\d+\]/.test(rest)) return null // another workbook
      if (rw.table('') == null) return null
      const end = bracket(i)
      out += f.slice(i, end)
      i = end
      continue
    }
    if (ch === '#') {
      const m = ERROR.exec(rest)
      if (m) {
        out += m[0]
        i += m[0].length
        continue
      }
    }
    if (/[0-9.]/.test(ch) && !identChar(f[i - 1])) {
      const m = NUMBER.exec(rest)
      if (m) {
        // a whole-row range such as 2:5 cannot be moved row by row
        if (rw.cell && (out.endsWith(':') || f[i + m[0].length] === ':')) return null
        out += m[0]
        i += m[0].length
        continue
      }
    }
    if (/[$A-Za-z]/.test(ch) && !identChar(f[i - 1])) {
      const m = CELL.exec(rest)
      const after = m ? f[i + m[0].length] : undefined
      if (m && !identChar(after) && after !== '(' && after !== '!' && after !== '[') {
        const first = moveCell(m[1], m[2], m[3], m[4])
        if (first == null) return null
        out += first
        i += m[0].length
        if (f[i] === ':') {
          const m2 = CELL.exec(f.slice(i + 1))
          if (!m2) return null
          if (rw.span && !rw.span(colNumber(m[2]), colNumber(m2[2]))) return null
          const second = moveCell(m2[1], m2[2], m2[3], m2[4])
          if (second == null) return null
          out += ':' + second
          i += 1 + m2[0].length
        }
        continue
      }
    }
    const id = IDENT.exec(rest)
    if (id && !identChar(f[i - 1])) {
      const word = id[0]
      const after = f[i + word.length]
      i += word.length
      if (after === '(') out += word
      else if (after === '!') {
        const next = rw.sheet(word)
        if (next == null) return null
        out += quoteSheet(next) + '!'
        i += 1
      } else if (after === '[') {
        const next = rw.table(word)
        if (next == null) return null
        const end = bracket(i)
        out += next + f.slice(i, end)
        i = end
      } else if (/^(TRUE|FALSE)$/i.test(word)) out += word
      else if (/^[A-Za-z]{1,3}$/.test(word) && (out.endsWith(':') || after === ':')) {
        // a whole-column range such as A:C
        if (rw.cell) return null
        out += word
      } else {
        if (!rw.name(word)) return null
        out += word
      }
      continue
    }
    out += ch
    i += 1
  }
  return out
}

// ---------------------------------------------------------------------------
// Cells

const clone = <T>(v: T): T => (v == null || typeof v !== 'object' ? v : structuredClone(v))

/**
 * Copies of cell styles, one per distinct source style. A workbook shares a
 * few style objects across thousands of cells (as ExcelJS does when reading),
 * so copying each once keeps big merges fast. Copies must not be mutated.
 */
function styleCopier(adjust?: (style: Partial<ExcelJS.Style>) => void) {
  const copies = new Map<object, Partial<ExcelJS.Style>>()
  return (style: Partial<ExcelJS.Style>): Partial<ExcelJS.Style> => {
    let copy = copies.get(style)
    if (!copy) {
      copy = structuredClone(style)
      adjust?.(copy)
      copies.set(style, copy)
    }
    return copy
  }
}

/** The value to keep for a formula cell: the rewritten formula, or its last result. */
function formulaValue(cell: ExcelJS.Cell, rewrite: (f: string) => string | null): ExcelJS.CellValue {
  const value = cell.value as ExcelJS.CellFormulaValue & { shareType?: string; ref?: string }
  const result = clone(cell.result ?? null) as ExcelJS.CellFormulaValue['result']
  const formula = cell.formula
  const next = formula ? rewrite(formula) : null
  if (next == null) return (result ?? null) as ExcelJS.CellValue
  if (value.shareType === 'array' && value.ref) {
    return { formula: next, result, shareType: 'array', ref: value.ref } as unknown as ExcelJS.CellValue
  }
  return { formula: next, result } as ExcelJS.CellValue
}

const isFormula = (cell: ExcelJS.Cell) => cell.type === ExcelJS.ValueType.Formula

/** Cells holding something, merged-away cells included. */
function usedBounds(ws: Sheet) {
  const rows: number[] = []
  let minC = Infinity
  let maxC = 0
  ws.eachRow((row, r) => {
    let any = false
    row.eachCell((cell, c) => {
      if (cell.type === ExcelJS.ValueType.Null) return
      if (cell.type === ExcelJS.ValueType.String && !String(cell.value).trim()) return
      any = true
      minC = Math.min(minC, c)
      maxC = Math.max(maxC, c)
    })
    if (any) rows.push(r)
  })
  return rows.length ? { rows, minC, maxC } : null
}

const headerKey = (cell: ExcelJS.Cell) => cell.text.trim().replace(/\s+/g, ' ').toLowerCase()

// ---------------------------------------------------------------------------
// Keep every sheet

type Taken = { sheets: Set<string>; tables: Set<string>; names: Set<string> }

function copyWholeSheet(src: ModelSheet, srcBook: Book, out: Book, name: string, rw: Rewriter, tableRenames: Map<string, string>): void {
  const model = modelOf(src)
  const media = model.media.flatMap((m) => {
    try {
      const img = srcBook.getImage(Number(m.imageId))
      return img ? [{ ...m, imageId: out.addImage(img) }] : []
    } catch {
      return []
    }
  })
  const tables = model.tables.flatMap((t) => {
    const table = tableOver(src, t, tableRenames.get(t.name.toLowerCase()) ?? t.name, t.tableRef)
    return table ? [table] : []
  })
  const ws = out.addWorksheet(name) as ModelSheet
  // ExcelJS writes the fit-to-page flag ahead of the outline settings, out of the
  // order Excel requires, and Excel then refuses the file. The outline settings
  // only place group summary rows, so they give way.
  const properties = model.properties as { outlineProperties?: unknown } | undefined
  const fitToPage = (model.pageSetup as { fitToPage?: boolean } | undefined)?.fitToPage
  const keptProperties = fitToPage && properties?.outlineProperties ? { ...properties, outlineProperties: undefined } : properties
  setModel(ws, { ...model, name, mergeCells: model.merges, media, tables, properties: keptProperties })
  ws.state = src.state
  // The model left out the columns that are exactly 9 wide.
  src.columns?.forEach((col, i) => {
    if (col.width === 9) ws.getColumn(i + 1).width = keepWidth(9)
  })

  // ExcelJS drops the style of the covered cells in a merge (their borders).
  const copyStyle = styleCopier()
  for (const range of model.merges) {
    const [tl, br = tl] = range.split(':')
    const a = CELL.exec(tl)
    const z = CELL.exec(br)
    if (!a || !z) continue
    for (let r = Number(a[4]); r <= Number(z[4]); r++) {
      for (let c = colNumber(a[2]); c <= colNumber(z[2]); c++) ws.getCell(r, c).style = copyStyle(src.getCell(r, c).style)
    }
  }

  ws.eachRow((row) =>
    row.eachCell((cell) => {
      if (!isFormula(cell)) return
      // shared formulas become ordinary ones, so each cell stands on its own
      cell.value = formulaValue(cell, (f) => rewriteFormula(f, rw))
    }),
  )
  for (const dv of Object.values(model.dataValidations ?? {})) {
    dv.formulae = dv.formulae?.map((f) => (typeof f === 'string' ? rewriteFormula(f, rw) ?? f : f))
  }
}

/**
 * Copies whole sheets of one file, with its tables and named ranges. Formulas
 * follow renamed sheets and tables; a formula naming a sheet that is not
 * copied keeps its value instead (dropUnknown), or stays as it is.
 */
function copySheets(file: string, book: Book, sheets: ModelSheet[], out: Book, taken: Taken, dropUnknown: boolean): void {
  const sheetRenames = new Map<string, string>()
  const named = sheets.map((ws) => {
    const name = uniqueSheetName(ws.name, file, taken.sheets)
    sheetRenames.set(ws.name.toLowerCase(), name)
    return { ws, name }
  })
  const tableRenames = new Map<string, string>()
  for (const ws of sheets) {
    for (const t of Object.values(ws.tables ?? {})) tableRenames.set(t.model.name.toLowerCase(), uniqueName(t.model.name, taken.tables))
  }
  // Named ranges come along when their name is free and their sheets are copied.
  const keptNames = new Set<string>()
  for (const dn of book.definedNames.model ?? []) {
    if (!dn.name || dn.name.startsWith('_xlnm') || taken.names.has(dn.name.toLowerCase())) continue
    const ranges = dn.ranges.map((r) =>
      rewriteFormula(r, { sheet: (s) => sheetRenames.get(s.toLowerCase()) ?? null, table: () => null, name: () => false }),
    )
    if (!ranges.length || ranges.some((r) => r == null)) continue
    taken.names.add(dn.name.toLowerCase())
    keptNames.add(dn.name.toLowerCase())
    for (const r of ranges) out.definedNames.add(r as string, dn.name)
  }
  const rw: Rewriter = {
    sheet: (s) => sheetRenames.get(s.toLowerCase()) ?? (dropUnknown ? null : s),
    table: (t) => (t ? (tableRenames.get(t.toLowerCase()) ?? (dropUnknown ? null : t)) : t),
    name: (n) => keptNames.has(n.toLowerCase()),
  }
  for (const { ws, name } of named) copyWholeSheet(ws, book, out, name, rw, tableRenames)
}

function mergeSheets(books: { file: string; book: Book }[], out: Book): void {
  // Excel tables and named ranges share one set of names.
  const names = new Set<string>()
  const taken: Taken = { sheets: new Set(), tables: names, names }
  for (const { file, book } of books) copySheets(file, book, book.worksheets as ModelSheet[], out, taken, false)
}

// ---------------------------------------------------------------------------
// Stack rows into one sheet

type Block = { file: string; book: Book; sheet: string; ws: ModelSheet; rows: number[]; minC: number; maxC: number }

/**
 * The whole sheet as laid out: every row from 1 to the last one with a value,
 * border, fill, merge or picture, blank rows included, columns from A.
 */
function sheetExtent(ws: Sheet): Pick<Block, 'rows' | 'minC' | 'maxC'> | null {
  let lastRow = 0
  let lastCol = 0
  const reach = (r: number, c: number) => {
    lastRow = Math.max(lastRow, r)
    lastCol = Math.max(lastCol, c)
  }
  ws.eachRow({ includeEmpty: true }, (row, r) => {
    row.eachCell({ includeEmpty: true }, (cell, c) => {
      const fill = cell.style.fill
      const shown =
        (cell.type !== ExcelJS.ValueType.Null && !(cell.type === ExcelJS.ValueType.String && !String(cell.value).trim())) ||
        Object.values(cell.style.border ?? {}).some((side) => !!(side as ExcelJS.Border | undefined)?.style) ||
        (fill?.type === 'pattern' && fill.pattern !== 'none') ||
        fill?.type === 'gradient'
      if (shown) reach(r, c)
    })
  })
  for (const range of modelOf(ws).merges) {
    const z = CELL.exec(range.split(':')[1] ?? range)
    if (z) reach(Number(z[4]), colNumber(z[2]))
  }
  for (const m of modelOf(ws).media) {
    const a = m.range?.br ?? m.range?.tl
    if (a) reach(Math.floor(a.nativeRow) + 1, Math.floor(a.nativeCol) + 1)
  }
  return lastRow ? { rows: Array.from({ length: lastRow }, (_, i) => i + 1), minC: 1, maxC: lastCol } : null
}

function headerKeys(b: Block): Set<string> {
  const row = b.ws.getRow(b.rows[0])
  const keys = new Set<string>()
  for (let c = b.minC; c <= b.maxC; c++) {
    const key = headerKey(row.getCell(c))
    if (key) keys.add(key)
  }
  return keys
}

/**
 * Whether the first row reads as the header of a table: two or more labels
 * side by side with no gaps, none merged across columns, spanning at least
 * half the sheet. A page title, or a title with a note further along the row,
 * is not a header.
 */
function looksTabular(b: Block): boolean {
  const top = b.rows[0]
  const row = b.ws.getRow(top)
  const filled: number[] = []
  for (let c = b.minC; c <= b.maxC; c++) if (headerKey(row.getCell(c))) filled.push(c)
  if (filled.length < 2) return false
  if (filled[filled.length - 1] - filled[0] + 1 !== filled.length) return false
  if (filled.length * 2 < b.maxC - b.minC + 1) return false
  return !modelOf(b.ws).merges.some((range) => {
    const [tl, br = tl] = range.split(':')
    const a = CELL.exec(tl)
    const z = CELL.exec(br)
    return !!a && !!z && Number(a[4]) <= top && Number(z[4]) >= top && colNumber(z[2]) > colNumber(a[2])
  })
}

/** At least half of a sheet's headers are already columns of the main table. */
function fits(keys: Set<string>, main: Set<string>): boolean {
  let hits = 0
  keys.forEach((k) => {
    if (main.has(k)) hits++
  })
  return hits > 0 && hits * 2 >= keys.size
}

/**
 * How each sheet is stacked. With a shared header, the main table is the first
 * sheet whose header the most other sheets share; it and the sheets that fit it
 * become one table, with the header once and columns matched by name. Every
 * other visible sheet is copied below as it is laid out (its own header, blank
 * rows, borders and pictures), in file order, so nothing is left out. Without a
 * shared header, or when no two sheets share one, every sheet is copied that
 * way. Hidden sheets keep a hidden tab of their own.
 */
function chooseBlocks(books: { file: string; book: Book }[], sharedHeader: boolean) {
  const visible: Block[] = []
  const aside: { file: string; book: Book; ws: ModelSheet }[] = []
  for (const { file, book } of books) {
    for (const ws of book.worksheets as ModelSheet[]) {
      const bounds = usedBounds(ws) ?? (modelOf(ws).media.length ? sheetExtent(ws) : null)
      if (!bounds) continue
      if (ws.state && ws.state !== 'visible') aside.push({ file, book, ws })
      else visible.push({ file, book, sheet: ws.name, ws, ...bounds })
    }
  }
  if (!visible.length) throw new ToolInputError('These files have no data to merge.')
  const asSections = (list: Block[]) => list.map((b) => ({ ...b, ...(sheetExtent(b.ws) ?? b) }))

  const tabular = sharedHeader ? visible.map(looksTabular) : visible.map(() => false)
  const keys = visible.map((b, i) => (tabular[i] ? headerKeys(b) : new Set<string>()))
  const scores = keys.map((k, i) => (tabular[i] ? keys.filter((other, j) => j !== i && tabular[j] && fits(other, k)).length : -1))
  const best = Math.max(...scores)
  if (best < 0 || (best === 0 && visible.length > 1)) return { table: [] as Block[], sections: asSections(visible), aside }

  const main = scores.indexOf(best)
  const table = [visible[main]]
  const rest: Block[] = []
  visible.forEach((b, i) => {
    if (i === main) return
    if (tabular[i] && fits(keys[i], keys[main])) table.push(b)
    else rest.push(b)
  })
  return { table, sections: asSections(rest), aside }
}

function stackSheets(books: { file: string; book: Book }[], out: Book, sharedHeader: boolean): void {
  const { table, sections, aside } = chooseBlocks(books, sharedHeader)
  const blocks = [...table, ...sections]

  const target = out.addWorksheet('Merged') as ModelSheet
  const sheetsPerFile = new Map<string, number>()
  blocks.forEach((b) => sheetsPerFile.set(b.file, (sheetsPerFile.get(b.file) ?? 0) + 1))
  const withSheet = [...sheetsPerFile.values()].some((n) => n > 1)
  const lead = table.length ? (withSheet ? 2 : 1) : 0

  // Output columns by header text: key -> output columns with that header.
  const byKey = new Map<string, number[]>()
  const keyOf: string[] = []
  const widthSet = new Set<number>()
  let nextCol = lead + 1
  let outRow = 0
  let tableRows = 0
  const sourceText: string[][] = [[], []]

  const setWidth = (outCol: number, ws: Sheet, c: number) => {
    if (widthSet.has(outCol)) return
    widthSet.add(outCol)
    const width = ws.getColumn(c).width
    if (width) target.getColumn(outCol).width = keepWidth(width)
  }

  const copyStyle = styleCopier()
  // The source columns take a row's borders and fill, not its number format or alignment.
  const leadStyle = styleCopier((style) => {
    delete style.numFmt
    style.alignment = { vertical: style.alignment?.vertical }
  })
  const copyCell = (from: ExcelJS.Cell, to: ExcelJS.Cell, rewrite: ((f: string) => string | null) | null) => {
    to.style = copyStyle(from.style)
    if (from.type === ExcelJS.ValueType.Merge) return
    if (isFormula(from)) to.value = formulaValue(from, (f) => (rewrite ? rewrite(f) : null))
    else to.value = clone(from.value)
  }

  const leadCells = (row: number, styleFrom: ExcelJS.Cell, file: string, sheet: string) => {
    const values = [file, sheet].slice(0, lead)
    values.forEach((v, k) => {
      const cell = target.getCell(row, k + 1)
      cell.style = leadStyle(styleFrom.style)
      cell.value = v
      sourceText[k].push(v)
    })
  }

  // Pictures move with the cells they sit on; each picture is stored once.
  const imageIds = new Map<Book, Map<number, number>>()
  const copyImages = (b: Block, colMap: Map<number, number>, rowMap: Map<number, number>) => {
    const move = (a: AnchorModel) => {
      const col = colMap.get(a.nativeCol + 1)
      const row = rowMap.get(a.nativeRow + 1)
      return col && row ? { ...a, nativeCol: col - 1, nativeRow: row - 1 } : null
    }
    for (const m of modelOf(b.ws).media) {
      const range = m.range
      if (m.type !== 'image' || !range?.tl) continue
      const tl = move(range.tl)
      const br = range.br ? move(range.br) : undefined
      if (!tl || br === null) continue
      const ids = imageIds.get(b.book) ?? new Map<number, number>()
      imageIds.set(b.book, ids)
      let id = ids.get(Number(m.imageId))
      if (id == null) {
        const img = b.book.getImage(Number(m.imageId))
        if (!img) continue
        id = out.addImage(img)
        ids.set(Number(m.imageId), id)
      }
      target.addImage(id, { tl, br, ext: range.ext, editAs: range.editAs } as unknown as ExcelJS.ImageRange)
    }
  }

  let firstHeaderFrom: ExcelJS.Cell | null = null
  blocks.forEach((b, index) => {
    const colMap = new Map<number, number>()
    let body = b.rows
    const inTable = index < table.length
    if (inTable) {
      const headerRow = b.ws.getRow(b.rows[0])
      body = b.rows.slice(1)
      const used = new Set<number>()
      for (let c = b.minC; c <= b.maxC; c++) {
        const key = headerKey(headerRow.getCell(c))
        const positional = lead + c - b.minC + 1
        let outCol: number | undefined
        if (key) outCol = byKey.get(key)?.find((n) => !used.has(n))
        else if (index > 0 && keyOf[positional] === '' && !used.has(positional)) outCol = positional
        if (outCol == null) {
          outCol = index === 0 ? positional : nextCol
          keyOf[outCol] = key
          byKey.set(key, [...(byKey.get(key) ?? []), outCol])
          // the header cell for a column; one added by a later sheet looks like the main header row
          const head = target.getCell(1, outCol)
          copyCell(headerRow.getCell(c), head, null)
          if (index > 0 && firstHeaderFrom) head.style = clone((firstHeaderFrom as ExcelJS.Cell).style)
          setWidth(outCol, b.ws, c)
        }
        nextCol = Math.max(nextCol, outCol + 1)
        used.add(outCol)
        colMap.set(c, outCol)
      }
      if (index === 0) {
        firstHeaderFrom = headerRow.getCell(b.minC)
        outRow = 1
        const r = target.getRow(1)
        if (headerRow.height) r.height = headerRow.height
        ;['Source file', 'Sheet'].slice(0, lead).forEach((v, k) => {
          const cell = target.getCell(1, k + 1)
          const style = clone((firstHeaderFrom as ExcelJS.Cell).style)
          delete style.numFmt
          cell.style = style
          cell.value = v
          sourceText[k].push(v)
        })
      }
    } else {
      for (let c = b.minC; c <= b.maxC; c++) {
        const outCol = lead + c - b.minC + 1
        colMap.set(c, outCol)
        setWidth(outCol, b.ws, c)
      }
    }

    const rowMap = new Map<number, number>()
    if (inTable && index === 0) rowMap.set(b.rows[0], 1)
    if (index === table.length && index > 0) outRow++ // a blank row between the table and the sheets after it
    for (const r of body) rowMap.set(r, ++outRow)

    // Formulas survive when each reference points at a copied cell, and a
    // range's columns are still side by side; otherwise the last value is kept.
    const rewrite = (f: string) =>
      rewriteFormula(f, {
        cell: (c, r) => (colMap.has(c) && rowMap.has(r) ? [colMap.get(c) as number, rowMap.get(r) as number] : null),
        span: (c1, c2) => {
          for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
            if (colMap.get(c) !== (colMap.get(c1) as number) + c - c1) return false
          }
          return true
        },
        sheet: () => null,
        table: () => null,
        name: () => false,
      })

    for (const [r, to] of rowMap) {
      if (inTable && index === 0 && to === 1) continue // header written above
      const row = b.ws.getRow(r)
      const dest = target.getRow(to)
      if (row.height) dest.height = row.height
      for (let c = b.minC; c <= b.maxC; c++) copyCell(row.getCell(c), dest.getCell(colMap.get(c) as number), rewrite)
      if (lead) leadCells(to, row.getCell(b.minC), b.file, b.sheet)
    }
    for (const range of modelOf(b.ws).merges) {
      const [tl, br = tl] = range.split(':')
      const a = CELL.exec(tl)
      const z = CELL.exec(br)
      if (!a || !z) continue
      const top = rowMap.get(Number(a[4]))
      const bottom = rowMap.get(Number(z[4]))
      const left = colMap.get(colNumber(a[2]))
      const right = colMap.get(colNumber(z[2]))
      if (!top || !bottom || !left || !right || right - left !== colNumber(z[2]) - colNumber(a[2])) continue
      try {
        target.mergeCellsWithoutStyle(top, left, bottom, right)
      } catch {
        // overlaps a merge already made: leave these cells unmerged
      }
    }
    copyImages(b, colMap, rowMap)
    if (inTable) tableRows = outRow
  })

  // Source columns: wide enough for their text.
  sourceText.slice(0, lead).forEach((texts, k) => {
    const longest = texts.reduce((n, t) => Math.max(n, t.length), 0)
    target.getColumn(k + 1).width = Math.min(48, Math.max(10, longest + 2))
  })

  // Frozen header and filter over the table, when its first sheet had them.
  if (table.length) {
    const first = table[0].ws
    const lastCol = nextCol - 1
    const view = first.views?.[0] as ExcelJS.WorksheetViewFrozen | undefined
    if (view?.state === 'frozen' && (view.ySplit ?? 0) > 0) {
      target.views = [{ state: 'frozen', ySplit: 1, xSplit: view.xSplit ? lead + Math.max(0, view.xSplit - table[0].minC + 1) : 0 }]
    }
    const firstTable = Object.values(first.tables ?? {})[0]?.model
    if (firstTable && !addTable(target, firstTable, lastCol, tableRows)) {
      target.autoFilter = { from: { row: 1, column: 1 }, to: { row: tableRows, column: lastCol } }
    } else if (!firstTable && first.autoFilter) {
      target.autoFilter = { from: { row: 1, column: 1 }, to: { row: tableRows, column: lastCol } }
    }
  }

  // Sheets that were not stacked keep their own tab, in file order.
  const names = new Set(['merged'])
  const taken: Taken = { sheets: new Set(['merged']), tables: names, names }
  for (const { file, book } of books) {
    const own = aside.filter((a) => a.book === book).map((a) => a.ws)
    const order = book.worksheets as ModelSheet[]
    own.sort((x, y) => order.indexOf(x) - order.indexOf(y))
    if (own.length) copySheets(file, book, own, out, taken, true)
  }
}

/**
 * A table definition for the range ref, built from the header cells there.
 * ExcelJS misreads tables (it loses the header row and the columns after a
 * calculated one), so only the range, style and totals flag are taken from
 * what it read. null when the header cannot name the columns (blank or
 * repeated headers): the cells then keep their own formatting without a table.
 */
function tableOver(ws: Sheet, model: TableModel, name: string, ref: string): TableModel | null {
  const [tl, br = tl] = ref.split(':')
  const a = CELL.exec(tl)
  const z = CELL.exec(br)
  if (!a || !z) return null
  const top = Number(a[4])
  const left = colNumber(a[2])
  const right = colNumber(z[2])
  const totals = !!model.totalsRow
  const lastData = Number(z[4]) - (totals ? 1 : 0)
  if (lastData <= top) return null
  const names: string[] = []
  for (let c = left; c <= right; c++) {
    const cell = ws.getCell(top, c)
    const text = cell.type === ExcelJS.ValueType.String || cell.type === ExcelJS.ValueType.RichText ? cell.text : ''
    if (!text.trim() || text !== text.trim() || names.some((n) => n.toLowerCase() === text.toLowerCase())) return null
    names.push(text)
  }
  const columns = names.map((n) => {
    const was = model.columns.find((col) => col.name === n)
    const fn = was?.totalsRowFunction
    return {
      name: n,
      filterButton: true,
      ...(totals && was?.totalsRowLabel ? { totalsRowLabel: was.totalsRowLabel } : {}),
      ...(totals && typeof fn === 'string' && fn !== 'custom' ? { totalsRowFunction: fn } : {}),
    }
  })
  return {
    name,
    displayName: name,
    tableRef: `${a[2]}${top}:${z[2]}${z[4]}`,
    autoFilterRef: `${a[2]}${top}:${z[2]}${lastData}`,
    headerRow: true,
    totalsRow: totals,
    columns,
    style: model.style,
  }
}

/** The main sheet's Excel table, stretched over the merged rows so its banded style carries over. */
function addTable(ws: ModelSheet, model: TableModel, lastCol: number, lastRow: number): boolean {
  if (modelOf(ws).merges.length) return false
  const table = tableOver(ws, { ...model, totalsRow: false }, 'Merged', `A1:${colLetters(lastCol)}${lastRow}`)
  return table ? attachTable(ws, table) : false
}

let TableClass: (new () => { model: TableModel }) | null = null

/** Remembers ExcelJS's (unexported) Table class from a table read from a file. */
function learnTableClass(books: Book[]): void {
  for (const b of books) {
    for (const ws of b.worksheets as ModelSheet[]) {
      const t = Object.values(ws.tables ?? {})[0]
      if (t) {
        TableClass = t.constructor as new () => { model: TableModel }
        return
      }
    }
  }
}

function attachTable(ws: ModelSheet, model: TableModel): boolean {
  if (!TableClass) return false
  const t = new TableClass()
  t.model = model
  ws.tables[model.name] = t
  return true
}

// ---------------------------------------------------------------------------

/**
 * "sheets": every sheet of every file, keeping its formatting and its name
 * (a repeated name gets the file name added). "stack": the rows of every
 * visible sheet one under the other on one sheet; with sharedHeader the first
 * row of each sheet is its header, columns are matched by header text, and
 * leading "Source file" (and "Sheet", when a file has several) columns record
 * where each row came from.
 */
export async function mergeWorkbooks(inputs: Input[], mode: MergeMode, sharedHeader = true): Promise<Uint8Array> {
  if (inputs.length < 2) throw new ToolInputError('Add at least two workbooks to merge.')
  const books = []
  for (const input of inputs) books.push({ file: input.name, book: await readBook(input) })
  learnTableClass(books.map((b) => b.book))

  const out = new ExcelJS.Workbook() as ThemedBook
  // Theme colours and fonts follow the first Excel file.
  const themed = books.find((b) => (b.book as ThemedBook)._themes)
  if (themed) out._themes = (themed.book as ThemedBook)._themes
  out.calcProperties = { fullCalcOnLoad: true }

  if (mode === 'sheets') mergeSheets(books, out)
  else stackSheets(books, out, sharedHeader)

  return new Uint8Array(await out.xlsx.writeBuffer())
}
