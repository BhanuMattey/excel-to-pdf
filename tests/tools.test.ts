// Run with: npm run test:tools
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument } from 'pdf-lib'
import * as XLSX from 'xlsx'
import { countPages, everyPage, imagesToPdf, mergePdfs, parseRanges, splitPdf, ToolInputError } from '../src/tools/pdfTools'
import { readFileSync } from 'node:fs'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { csvsToWorkbook, detectDelimiter, parseCsv, sheetName, toCell, workbookToCsv } from '../src/tools/sheetTools'
import { mergeWorkbooks, rewriteFormula } from '../src/tools/excelMerge'

async function pdfWith(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 300])
  return doc.save()
}

// 1x1 PNG and a 2x1 JPEG.
const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
const JPG = Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAIBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64'))

test('mergePdfs keeps every page in order', async () => {
  const out = await mergePdfs([{ name: 'a', bytes: await pdfWith(2) }, { name: 'b', bytes: await pdfWith(3) }])
  const doc = await PDFDocument.load(out)
  assert.equal(doc.getPageCount(), 5)
  assert.deepEqual(doc.getPages().map((p) => Math.round(p.getWidth())), [200, 201, 200, 201, 202])
})

test('mergePdfs needs two files and names an unreadable one', async () => {
  await assert.rejects(mergePdfs([{ name: 'a', bytes: await pdfWith(1) }]), ToolInputError)
  await assert.rejects(mergePdfs([{ name: 'a', bytes: await pdfWith(1) }, { name: 'bad.pdf', bytes: new Uint8Array([1, 2, 3]) }]), /bad\.pdf/)
})

test('parseRanges reads pages and ranges and explains mistakes', () => {
  assert.deepEqual(parseRanges('1-3, 5', 8), { ranges: [[1, 3], [5, 5]] })
  assert.deepEqual(parseRanges(' 2 ;7-8 ', 8), { ranges: [[2, 2], [7, 8]] })
  assert.match((parseRanges('4-2', 8) as { error: string }).error, /backwards/)
  assert.match((parseRanges('9', 8) as { error: string }).error, /8 pages/)
  assert.match((parseRanges('a', 8) as { error: string }).error, /not a page/)
  assert.ok('error' in parseRanges('', 8))
})

test('splitPdf makes one file per range', async () => {
  const src = await pdfWith(5)
  const parts = await splitPdf(src, [[1, 2], [5, 5]])
  assert.equal(parts.length, 2)
  assert.equal(await countPages(parts[0]), 2)
  assert.equal(await countPages(parts[1]), 1)
  assert.equal((await splitPdf(src, everyPage(5))).length, 5)
})

test('imagesToPdf makes a page per image', async () => {
  const fit = await PDFDocument.load(await imagesToPdf([{ name: 'p.png', kind: 'png', bytes: PNG }, { name: 'j.jpg', kind: 'jpg', bytes: JPG }], { pageSize: 'fit', marginPt: 0 }))
  assert.equal(fit.getPageCount(), 2)
  assert.equal(fit.getPage(1).getWidth(), 2)
  const a4 = await PDFDocument.load(await imagesToPdf([{ name: 'j.jpg', kind: 'jpg', bytes: JPG }], { pageSize: 'a4', marginPt: 24 }))
  assert.equal(Math.round(a4.getPage(0).getWidth()), 842) // wide image turns the page to landscape
  await assert.rejects(imagesToPdf([{ name: 'x.png', kind: 'png', bytes: new Uint8Array([0]) }]), /x\.png/)
})

test('parseCsv handles quotes, embedded separators and newlines', () => {
  const rows = parseCsv('﻿name,amount\r\n"Rao, Asha","1,250.50"\n"say ""hi""\nthere",3\n', ',')
  assert.deepEqual(rows, [['name', 'amount'], ['Rao, Asha', '1,250.50'], ['say "hi"\nthere', '3']])
})

test('detectDelimiter finds semicolons and tabs', () => {
  assert.equal(detectDelimiter('a;b;c\n1;2;3'), ';')
  assert.equal(detectDelimiter('a\tb\n1\t2'), '\t')
  assert.equal(detectDelimiter('a,b\n1,2'), ',')
})

test('toCell keeps identifiers as text and numbers as numbers', () => {
  assert.equal(toCell('1250.5'), 1250.5)
  assert.equal(toCell('1,250.50'), 1250.5)
  assert.equal(toCell('-42'), -42)
  assert.equal(toCell('007'), '007')
  assert.equal(toCell('1234567890123456'), '1234567890123456')
  assert.equal(toCell('12/03/2026'), '12/03/2026')
  assert.equal(toCell(''), null)
})

test('sheetName is short, legal and unique', () => {
  const taken = new Set<string>()
  assert.equal(sheetName('sales/2026:Q1.csv', taken), 'sales 2026 Q1')
  assert.equal(sheetName('sales/2026:Q1.csv', taken), 'sales 2026 Q1 (2)')
  assert.ok(sheetName('x'.repeat(40), taken).length <= 31)
})

test('csvsToWorkbook writes one typed sheet per file', () => {
  const book = XLSX.read(csvsToWorkbook([{ name: 'a.csv', text: 'n,v\nx,5' }, { name: 'b.csv', text: 'k;w\ny;6' }]), { type: 'array' })
  assert.deepEqual(book.SheetNames, ['a', 'b'])
  assert.equal(book.Sheets.a.B2.v, 5)
  assert.equal(book.Sheets.a.B2.t, 'n')
  assert.equal(book.Sheets.b.B2.v, 6)
})

function book(rows: unknown[][], name = 'Sheet1'): Uint8Array {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name)
  return new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }))
}

test('mergeWorkbooks stacks rows under one header with the source file', async () => {
  const out = XLSX.read(await mergeWorkbooks([
    { name: 'jan.xlsx', data: book([['Item', 'Qty'], ['A', 1]]) },
    { name: 'feb.xlsx', data: book([['Item', 'Qty'], ['B', 2], ['C', 3]]) },
  ], 'stack'), { type: 'array' })
  const rows = XLSX.utils.sheet_to_json(out.Sheets.Merged, { header: 1 })
  assert.deepEqual(rows, [['Source file', 'Item', 'Qty'], ['jan.xlsx', 'A', 1], ['feb.xlsx', 'B', 2], ['feb.xlsx', 'C', 3]])
})

test('mergeWorkbooks keeps sheet names and names a repeat after its file', async () => {
  const out = XLSX.read(await mergeWorkbooks([
    { name: 'a.xlsx', data: book([['x']]) },
    { name: 'b.xlsx', data: book([['y']]) },
    { name: 'b.xlsx', data: book([['z']]) },
  ], 'sheets'), { type: 'array' })
  assert.deepEqual(out.SheetNames, ['Sheet1', 'Sheet1 (b)', 'Sheet1 (2)'])
})

test('mergeWorkbooks needs two readable files', async () => {
  await assert.rejects(mergeWorkbooks([{ name: 'a.xlsx', data: book([['x']]) }], 'stack'), ToolInputError)
  await assert.rejects(mergeWorkbooks([{ name: 'a.xlsx', data: book([['x']]) }, { name: 'bad.xlsx', data: new Uint8Array([80, 75, 3, 4, 0]) }], 'sheets'), /bad\.xlsx/)
})

// Workbooks saved by Excel: jan has a bordered, coloured range with formulas, a
// merged notes row, a second sheet and a hidden one; feb has an Excel table
// (columns in another order, plus Region), a summary sheet and a named range.
const fixture = (file: string) => ({ name: file.replace('merge-', ''), data: new Uint8Array(readFileSync(`tests/fixtures/${file}`)) })

/** An old-format .xls, as SheetJS writes it. */
function xls(): { name: string; data: Uint8Array } {
  const ws = XLSX.utils.aoa_to_sheet([['Date', 'Item', 'Qty', 'Price', 'Amount'], [46085, 'Folders', 6, 40, 240]])
  ws.A2.z = 'dd-mmm-yyyy'
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Sales')
  return { name: 'mar.xls', data: new Uint8Array(XLSX.write(wb, { bookType: 'biff8', type: 'array' })) }
}

async function openBook(data: Uint8Array): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer)
  return wb
}

const fillOf = (c: ExcelJS.Cell) => (c.fill as ExcelJS.FillPattern | undefined)?.fgColor?.argb
const formulaOf = (c: ExcelJS.Cell) => (c.value as ExcelJS.CellFormulaValue).formula

test('stacking keeps every matching sheet, its formatting and its formulas', async () => {
  const wb = await openBook(await mergeWorkbooks([fixture('merge-jan.xlsx'), fixture('merge-feb.xlsx'), xls()], 'stack'))
  const ws = wb.getWorksheet('Merged')!
  const row = (r: number) => (ws.getRow(r).values as unknown[]).slice(1)
  assert.deepEqual(row(1), ['Source file', 'Sheet', 'Date', 'Item', 'Qty', 'Price', 'Amount', 'Region'])
  // jan: header colours, borders, italic text, the total formula, the merged notes row
  assert.equal(fillOf(ws.getCell('C1')), 'FF17603F')
  assert.equal(ws.getCell('C1').font?.bold, true)
  assert.equal(ws.getCell('D3').font?.italic, true)
  assert.equal(ws.getCell('E2').border?.top?.style, 'thin')
  assert.equal(ws.getCell('F2').numFmt, '#,##0.00')
  assert.equal(formulaOf(ws.getCell('G5')), 'SUM(G2:G4)')
  assert.ok((ws.model as unknown as { merges: string[] }).merges.includes('C6:G6'))
  assert.equal(ws.getCell('B7').value, 'Returns')
  // feb: columns matched by header text although they are in another order
  assert.deepEqual(row(8).slice(2), [new Date(Date.UTC(2026, 1, 2)), 'Stapler', 3, 150, 450, 'North'])
  // the .xls: same date, no timezone shift
  assert.equal(ws.getCell('A10').value, 'mar.xls')
  assert.deepEqual(ws.getCell('C10').value, new Date(Date.UTC(2026, 2, 4)))
  assert.ok((ws.getColumn('D').width ?? 0) > 20)
  assert.equal((ws.views[0] as ExcelJS.WorksheetViewFrozen).ySplit, 1)
  // a sheet with other columns follows the table after a blank row, as it is laid out; a hidden one keeps its tab
  assert.equal(ws.getRow(11).cellCount, 0)
  assert.deepEqual(row(12), ['feb.xlsx', 'Summary', 'Total sales', 700])
  assert.equal(ws.actualRowCount, 13)
  assert.deepEqual(wb.worksheets.map((s) => [s.name, s.state]), [['Merged', 'visible'], ['Lookup', 'hidden']])
})

test('stacking around an Excel table stretches the table over every row', async () => {
  const wb = await openBook(await mergeWorkbooks([fixture('merge-feb.xlsx'), fixture('merge-jan.xlsx')], 'stack'))
  const table = wb.getWorksheet('Merged')!.getTables()[0] as unknown as { model: { tableRef: string; headerRow: boolean; columns: unknown[]; style: { theme: string } } }
  assert.equal(table.model.tableRef, 'A1:H9')
  assert.equal(table.model.headerRow, true)
  assert.equal(table.model.columns.length, 8)
  assert.equal(table.model.style.theme, 'TableStyleMedium9')
  // jan's formula follows its columns to their new places
  assert.equal(formulaOf(wb.getWorksheet('Merged')!.getCell('G4')), 'E4*F4')
})

test('keeping every sheet keeps tables, merged borders, names and cross-sheet formulas', async () => {
  const wb = await openBook(await mergeWorkbooks([fixture('merge-jan.xlsx'), fixture('merge-feb.xlsx')], 'sheets'))
  assert.deepEqual(wb.worksheets.map((s) => [s.name, s.state]), [
    ['Sales', 'visible'], ['Returns', 'visible'], ['Lookup', 'hidden'], ['Sales (feb)', 'visible'], ['Summary', 'visible'],
  ])
  const jan = wb.getWorksheet('Sales')!
  assert.equal(jan.getCell('E6').border?.right?.style, 'thin')
  assert.equal(jan.getRow(1).height, 27.95)
  const table = wb.getWorksheet('Sales (feb)')!.getTables()[0] as unknown as { model: { name: string; tableRef: string; columns: { name: string }[] } }
  assert.equal(table.model.name, 'FebSales')
  assert.deepEqual(table.model.columns.map((c) => c.name), ['Item', 'Date', 'Qty', 'Price', 'Amount', 'Region'])
  const summary = wb.getWorksheet('Summary')!
  assert.equal(formulaOf(summary.getCell('B1')), 'SUM(FebSales[Amount])')
  assert.equal(formulaOf(summary.getCell('B2')), `SUMIF('Sales (feb)'!A2:A3,"Pens",'Sales (feb)'!C2:C3)`)
  assert.deepEqual(wb.definedNames.model, [{ name: 'Regions', ranges: ["'Sales (feb)'!$F$2:$F$3"] }])
})

/**
 * A workbook laid out like a page converted from a PDF, written the way some
 * other tools write one: the picture's drawing in the default XML namespace, a
 * 10.5 pt font, a column exactly 9 wide, and fit-to-page next to outline settings.
 */
async function pageBook(): Promise<{ name: string; data: Uint8Array }> {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Page 1', {
    pageSetup: { fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    properties: { outlineProperties: { summaryBelow: true, summaryRight: true } } as unknown as ExcelJS.WorksheetProperties,
  })
  ws.getCell('A1').value = 'Annual report'
  ws.getCell('A1').font = { name: 'Arial', size: 10.5, bold: true }
  ws.getRow(3).values = ['Name', 'Total']
  ws.getRow(4).values = ['Asha', 12]
  for (const ref of ['A3', 'B3', 'A4', 'B4']) ws.getCell(ref).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
  ws.getColumn(1).width = 30
  ws.addImage(wb.addImage({ buffer: Buffer.from(PNG), extension: 'png' }), { tl: { col: 2, row: 0 }, ext: { width: 20, height: 20 } })
  wb.addWorksheet('Page 2').getCell('A1').value = 'Notes'
  const zip = await JSZip.loadAsync(await wb.xlsx.writeBuffer())
  const drawing = await zip.file('xl/drawings/drawing1.xml')!.async('string')
  zip.file('xl/drawings/drawing1.xml', drawing.replace(/<(\/?)xdr:/g, '<$1').replace('xmlns:xdr=', 'xmlns='))
  const sheet = await zip.file('xl/worksheets/sheet1.xml')!.async('string')
  zip.file('xl/worksheets/sheet1.xml', sheet.replace('</cols>', '<col min="2" max="2" width="9" customWidth="1"/></cols>'))
  return { name: 'report.xlsx', data: await zip.generateAsync({ type: 'uint8array' }) }
}

test('merging reads workbooks other tools wrote, with their pictures, font sizes and widths', async () => {
  const sheets = await mergeWorkbooks([await pageBook(), { name: 'b.xlsx', data: book([['x']]) }], 'sheets')
  const wb = await openBook(sheets)
  const page = wb.getWorksheet('Page 1')!
  // ExcelJS itself reads 10.5 as 10, so the written styles are checked instead.
  const fontSizes = async (data: Uint8Array) => (await (await JSZip.loadAsync(data)).file('xl/styles.xml')!.async('string')).match(/<sz val="[\d.]+"/g)
  assert.ok((await fontSizes(sheets))?.includes('<sz val="10.5"'))
  assert.equal(page.getCell('B4').border?.right?.style, 'thin')
  assert.ok(Math.abs((page.getColumn(2).width ?? 0) - 9) < 0.01)
  assert.equal(page.getImages().length, 1)
  // Excel refuses a sheet whose fit-to-page flag is written ahead of its outline settings.
  const xml = await (await JSZip.loadAsync(sheets)).file('xl/worksheets/sheet1.xml')!.async('string')
  assert.ok(!/<pageSetUpPr[^>]*\/><outlinePr/.test(xml))

  // Stacked, sheets that are not tables are copied one after another as they are laid out.
  const stackedData = await mergeWorkbooks([await pageBook(), { name: 'b.xlsx', data: book([['x']]) }], 'stack')
  assert.ok((await fontSizes(stackedData))?.includes('<sz val="10.5"'))
  const stacked = await openBook(stackedData)
  assert.deepEqual(stacked.worksheets.map((s) => s.name), ['Merged'])
  const merged = stacked.getWorksheet('Merged')!
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((r) => merged.getCell(r, 1).value), ['Annual report', null, 'Name', 'Asha', 'Notes', 'x'])
  assert.equal(merged.getCell('A1').font?.bold, true)
  assert.equal(merged.getCell('B3').border?.top?.style, 'thin')
  assert.equal(merged.getImages().length, 1)
})

test('rewriteFormula moves references and leaves the rest alone', () => {
  const move = { cell: (c: number, r: number): [number, number] => [c + 1, r + 10], sheet: () => null, table: () => null, name: () => false }
  assert.equal(rewriteFormula('SUM($B$2:C4)*2+"B2"&LOG10(A1)', move), 'SUM($C$12:D14)*2+"B2"&LOG10(B11)')
  assert.equal(rewriteFormula('SUM(A:A)', move), null)
  assert.equal(rewriteFormula('Other!A1', move), null)
  assert.equal(rewriteFormula('Rate*A1', move), null)
  const rename = { sheet: (s: string) => (s === 'Data' ? 'Data (feb)' : s), table: (t: string) => t, name: () => true }
  assert.equal(rewriteFormula("Data!A1+'Data'!B2+SUM(A:A)+[@Qty]", rename), "'Data (feb)'!A1+'Data (feb)'!B2+SUM(A:A)+[@Qty]")
})

test('workbookToCsv reads the first sheet', () => {
  assert.equal(workbookToCsv(book([['a', 'b'], [1, 2]])).trim(), 'a,b\n1,2')
})
